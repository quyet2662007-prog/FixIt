/**
 * main.js – Logic trang public
 * Sử dụng jQuery, fetch/Promise, jQuery Validate, Bootstrap Modal
 */

$(document).ready(function () {

  // ==========================================
  // 1. NAVBAR – scroll effect
  // ==========================================
  $(window).on("scroll", function () {
    if ($(this).scrollTop() > 50) {
      $("#mainNav").addClass("scrolled");
    } else {
      $("#mainNav").removeClass("scrolled");
    }
  });

  // ==========================================
  // 2. TẢI DANH SÁCH DỊCH VỤ
  // ==========================================
  function loadServices() {
    $("#servicesLoading").show();
    $("#servicesGrid").empty();

    ServicesAPI.getAll()
      .then(function (services) {
        $("#servicesLoading").hide();

        if (!services || services.length === 0) {
          $("#servicesGrid").html('<p class="text-center text-muted">Chưa có dịch vụ nào.</p>');
          return;
        }

        const icons = ["bi-wrench-adjustable", "bi-lightning-charge", "bi-droplet", "bi-snow2", "bi-hammer", "bi-brush"];

        services.forEach(function (service, index) {
          const icon = icons[index % icons.length];
          const card = `
            <div class="col-sm-6 col-lg-4">
              <div class="service-card" data-id="${service.id}" style="animation-delay:${index * 0.1}s">
                <div class="service-icon"><i class="bi ${icon}"></i></div>
                <h5>${service.name}</h5>
                <p>${service.description || "Dịch vụ chuyên nghiệp, uy tín."}</p>
                <span class="service-price">${formatPrice(service.price)}</span>
                <div class="mt-3">
                  <button class="btn btn-sm btn-outline-custom btn-detail" data-id="${service.id}">
                    Xem chi tiết <i class="bi bi-arrow-right ms-1"></i>
                  </button>
                </div>
              </div>
            </div>`;
          $("#servicesGrid").append(card);

          // Populate booking select
          $("#serviceSelect").append(
            `<option value="${service.id}">${service.name} – ${formatPrice(service.price)}</option>`
          );
        });
      })
      .catch(function (err) {
        $("#servicesLoading").hide();
        $("#servicesGrid").html(
          `<div class="col-12"><div class="alert alert-danger">Không thể tải dịch vụ. Vui lòng kiểm tra kết nối API.</div></div>`
        );
      });
  }

  // ==========================================
  // 3. TẢI DANH SÁCH KỸ THUẬT VIÊN
  // ==========================================
  function loadTechnicians() {
    $("#techLoading").show();
    $("#techniciansGrid").empty();

    TechniciansAPI.getAll()
      .then(function (techs) {
        $("#techLoading").hide();

        if (!techs || techs.length === 0) {
          $("#techniciansGrid").html('<p class="text-center text-muted">Chưa có kỹ thuật viên.</p>');
          return;
        }

        techs.forEach(function (tech, index) {
          const initials = tech.name ? tech.name.split(" ").map(w => w[0]).join("").toUpperCase() : "KTV";
          const card = `
            <div class="col-sm-6 col-md-4 col-lg-3">
              <div class="tech-card" style="animation-delay:${index * 0.1}s">
                <div class="tech-avatar">${initials}</div>
                <h5>${tech.name}</h5>
                <div class="rating">
                  <i class="bi bi-star-fill text-warning"></i>
                  ${tech.rating || "5.0"} · ${tech.experience || "1"} năm KN
                </div>
              </div>
            </div>`;
          $("#techniciansGrid").append(card);

          // Populate booking select
          $("#technicianSelect").append(
            `<option value="${tech.id}">${tech.name}</option>`
          );
        });
      })
      .catch(function (err) {
        $("#techLoading").hide();
        $("#techniciansGrid").html(
          `<div class="col-12"><div class="alert alert-danger">Không thể tải kỹ thuật viên.</div></div>`
        );
      });
  }

  // ==========================================
  // 4. SERVICE DETAIL MODAL (show/hide/fadein)
  // ==========================================
  $(document).on("click", ".btn-detail", function () {
    const serviceId = $(this).data("id");

    ServicesAPI.getById(serviceId)
      .then(function (service) {
        $("#serviceModalTitle").text(service.name);
        $("#serviceModalBody").html(`
          <div class="mb-3">
            <p>${service.description || "Dịch vụ chuyên nghiệp, cam kết chất lượng."}</p>
          </div>
          <ul class="list-unstyled">
            <li class="mb-2"><i class="bi bi-check-circle-fill text-success me-2"></i>Bảo hành 6 tháng</li>
            <li class="mb-2"><i class="bi bi-check-circle-fill text-success me-2"></i>Thợ lành nghề, có chứng chỉ</li>
            <li class="mb-2"><i class="bi bi-check-circle-fill text-success me-2"></i>Báo giá minh bạch trước khi làm</li>
          </ul>
          <div class="p-3 rounded-3" style="background:var(--bg-light)">
            <strong>Giá từ:</strong> <span class="text-primary fw-bold fs-5">${formatPrice(service.price)}</span>
          </div>
        `);

        // Bootstrap Modal – show với fadeIn effect
        const modal = new bootstrap.Modal(document.getElementById("serviceModal"));

        // jQuery fadeIn kết hợp Bootstrap modal events
        $("#serviceModal").on("shown.bs.modal", function () {
          $(this).find(".modal-content").hide().fadeIn(300);
        });

        modal.show();
      })
      .catch(function () {
        alert("Không thể tải thông tin dịch vụ.");
      });
  });

  // ==========================================
  // 5. BOOKING FORM – jQuery Validate
  // ==========================================

  // Set min date = hôm nay
  const today = new Date().toISOString().split("T")[0];
  $("#bookingDate").attr("min", today);

  // Thêm method validate SĐT Việt Nam
  $.validator.addMethod("vietnamPhone", function (value) {
    return /^(0|\+84)[3-9][0-9]{8}$/.test(value.replace(/\s/g, ""));
  }, "Số điện thoại không hợp lệ (VD: 0901234567)");

  $("#bookingForm").validate({
    rules: {
      customerName: {
        required: true,
        minlength: 2
      },
      phone: {
        required: true,
        vietnamPhone: true
      },
      address: {
        required: true,
        minlength: 5
      },
      serviceId: {
        required: true
      },
      bookingDate: {
        required: true
      }
    },
    messages: {
      customerName: {
        required: "Vui lòng nhập họ tên",
        minlength: "Họ tên phải có ít nhất 2 ký tự"
      },
      phone: {
        required: "Vui lòng nhập số điện thoại"
      },
      address: {
        required: "Vui lòng nhập địa chỉ",
        minlength: "Địa chỉ phải có ít nhất 5 ký tự"
      },
      serviceId: {
        required: "Vui lòng chọn dịch vụ"
      },
      bookingDate: {
        required: "Vui lòng chọn ngày hẹn"
      }
    },
    errorPlacement: function (error, element) {
      error.insertAfter(element);
    },
    highlight: function (element) {
      $(element).addClass("error");
    },
    unhighlight: function (element) {
      $(element).removeClass("error");
    },
    submitHandler: function (form) {
      submitBooking();
    }
  });

  // ==========================================
  // 6. GỬI ĐẶT LỊCH
  // ==========================================
  function submitBooking() {
    const $btn = $("#submitBooking");
    const $spinner = $("#submitSpinner");

    // Show loading state
    $btn.prop("disabled", true);
    $spinner.removeClass("d-none");

    const bookingData = {
      customerName: $("#customerName").val().trim(),
      phone: $("#phone").val().trim(),
      address: $("#address").val().trim(),
      serviceId: $("#serviceSelect").val(),
      serviceName: $("#serviceSelect option:selected").text(),
      technicianId: $("#technicianSelect").val() || null,
      technicianName: $("#technicianSelect option:selected").text() || null,
      bookingDate: $("#bookingDate").val(),
      note: $("#note").val().trim(),
      status: "pending",
      createdAt: new Date().toISOString()
    };

    BookingsAPI.create(bookingData)
      .then(function (result) {
        // Reset form
        $("#bookingForm")[0].reset();
        $btn.prop("disabled", false);
        $spinner.addClass("d-none");

        // Hiển thị mã đặt lịch
        $("#bookingCode").text("#BK" + result.id.toString().padStart(4, "0"));

        // Show success modal với fadeIn
        const successModal = new bootstrap.Modal(document.getElementById("successModal"));

        $("#successModal").one("show.bs.modal", function () {
          $(this).find(".modal-content").css("opacity", 0);
        });
        $("#successModal").one("shown.bs.modal", function () {
          $(this).find(".modal-content").animate({ opacity: 1 }, 400);
        });

        successModal.show();
      })
      .catch(function (err) {
        $btn.prop("disabled", false);
        $spinner.addClass("d-none");
        alert("Đặt lịch thất bại. Vui lòng thử lại sau.");
      });
  }

  // ==========================================
  // 7. SMOOTH SCROLL cho nav links
  // ==========================================
  $('a[href^="#"]').on("click", function (e) {
    const target = $(this).attr("href");
    if ($(target).length) {
      e.preventDefault();
      $("html, body").animate({ scrollTop: $(target).offset().top - 70 }, 500);
    }
  });

  // ==========================================
  // UTILITY
  // ==========================================
  function formatPrice(price) {
    if (!price) return "Liên hệ";
    return Number(price).toLocaleString("vi-VN") + "đ";
  }

  // ==========================================
  // INIT – tải dữ liệu khi trang load
  // ==========================================
  loadServices();
  loadTechnicians();
});
