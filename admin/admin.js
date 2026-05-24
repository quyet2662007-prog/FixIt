/**
 * admin.js – Logic trang Admin
 * CRUD đầy đủ cho Services, Technicians, Bookings
 * Sử dụng jQuery, fetch/Promise, Bootstrap Modal, jQuery Validate
 */

$(document).ready(function () {

  // ==========================================
  // STATE
  // ==========================================
  let currentDeleteAction = null;
  let currentBookingId    = null;
  let allBookings         = [];

  // ==========================================
  // HELPERS
  // ==========================================
  function formatPrice(price) {
    if (!price) return "Liên hệ";
    return Number(price).toLocaleString("vi-VN") + "đ";
  }

  function formatDate(dateStr) {
    if (!dateStr) return "–";
    const d = new Date(dateStr);
    if (isNaN(d)) return dateStr;
    return d.toLocaleDateString("vi-VN");
  }

  /** Hiện toast thông báo */
  function showToast(msg, type) {
    const $toast = $("#toastMsg");
    $toast.removeClass("bg-success bg-danger bg-warning").addClass("bg-" + (type || "success"));
    $("#toastText").text(msg);
    const toast = new bootstrap.Toast($toast[0], { delay: 2800 });
    toast.show();
  }

  /** Hiển thị loading trong một container */
  function showLoading(selector) {
    $(selector).html('<div class="text-center py-4"><div class="spinner-border spinner-border-sm text-primary"></div><p class="text-muted mt-2 small">Đang tải...</p></div>');
  }

  /** Hiện modal với jQuery fadeIn */
  function openModalWithFade(modalId) {
    const modal = new bootstrap.Modal(document.getElementById(modalId));
    $("#" + modalId).one("show.bs.modal", function () {
      $(this).find(".modal-content").css({ opacity: 0, transform: "scale(0.95)" });
    });
    $("#" + modalId).one("shown.bs.modal", function () {
      $(this).find(".modal-content").animate({ opacity: 1 }, 250);
      $(this).find(".modal-content").css("transform", "scale(1)");
    });
    modal.show();
  }

  function closeModal(modalId) {
    const el = document.getElementById(modalId);
    const m = bootstrap.Modal.getInstance(el);
    if (m) {
      $(el).find(".modal-content").fadeOut(200, function () {
        m.hide();
        $(el).find(".modal-content").show().css("opacity", "");
      });
    }
  }

  // ==========================================
  // SIDEBAR TOGGLE
  // ==========================================
  $("#sidebarToggle").on("click", function () {
    const $sidebar = $("#sidebar");
    const $main    = $("#mainContent");
    if (window.innerWidth <= 768) {
      $sidebar.toggleClass("mobile-open");
    } else {
      $sidebar.toggleClass("collapsed");
      $main.toggleClass("collapsed");
    }
  });

  // ==========================================
  // TAB NAVIGATION
  // ==========================================
  const tabTitles = {
    dashboard:   "Dashboard",
    services:    "Dịch vụ",
    technicians: "Kỹ thuật viên",
    bookings:    "Đặt lịch"
  };

  $(".sidebar-link").on("click", function (e) {
    e.preventDefault();
    const tab = $(this).data("tab");

    $(".sidebar-link").removeClass("active");
    $(this).addClass("active");

    $(".tab-content-pane").addClass("d-none");
    $("#tab-" + tab).removeClass("d-none");
    $("#pageTitle").text(tabTitles[tab]);

    // Tải dữ liệu khi chuyển tab
    if (tab === "services")    loadServicesTable();
    if (tab === "technicians") loadTechniciansTable();
    if (tab === "bookings")    loadBookingsTable();

    // Đóng sidebar trên mobile
    if (window.innerWidth <= 768) $("#sidebar").removeClass("mobile-open");
  });

  // ==========================================
  // DASHBOARD
  // ==========================================
  function loadDashboard() {
    // Tải song song 3 API cùng lúc với Promise.all
    Promise.all([
      ServicesAPI.getAll(),
      TechniciansAPI.getAll(),
      BookingsAPI.getAll()
    ])
      .then(function (results) {
        const services    = results[0];
        const technicians = results[1];
        const bookings    = results[2];

        $("#statServices").text(services.length);
        $("#statTechs").text(technicians.length);
        $("#statBookings").text(bookings.length);
        $("#statPending").text(bookings.filter(b => b.status === "pending").length);

        // Recent bookings – hiện 5 cái gần nhất
        const recent = [...bookings].reverse().slice(0, 5);
        if (recent.length === 0) {
          $("#recentBookings").html('<p class="text-muted text-center py-3">Chưa có đặt lịch nào.</p>');
          return;
        }
        let html = '<div class="table-responsive"><table class="admin-table"><thead><tr><th>Khách hàng</th><th>Dịch vụ</th><th>Ngày hẹn</th><th>Trạng thái</th></tr></thead><tbody>';
        recent.forEach(function (b) {
          html += `<tr>
            <td><strong>${b.customerName || "–"}</strong><br><small class="text-muted">${b.phone || ""}</small></td>
            <td>${b.serviceName || "–"}</td>
            <td>${formatDate(b.bookingDate)}</td>
            <td><span class="status-badge status-${b.status || "pending"}">${statusLabel(b.status)}</span></td>
          </tr>`;
        });
        html += '</tbody></table></div>';
        $("#recentBookings").html(html);
      })
      .catch(function () {
        $("#recentBookings").html('<div class="alert alert-warning">Không thể tải dữ liệu. Kiểm tra cấu hình API.</div>');
      });
  }

  function statusLabel(status) {
    const map = { pending: "Chờ xử lý", confirmed: "Đã xác nhận", completed: "Hoàn thành", cancelled: "Đã hủy" };
    return map[status] || "Chờ xử lý";
  }

  // ==========================================
  // ========== SERVICES CRUD =================
  // ==========================================

  function loadServicesTable() {
    showLoading("#servicesTableWrap");
    ServicesAPI.getAll()
      .then(function (services) {
        if (!services || services.length === 0) {
          $("#servicesTableWrap").html('<p class="text-center text-muted py-4">Chưa có dịch vụ nào. Hãy thêm mới!</p>');
          return;
        }
        let html = `<div class="table-responsive"><table class="admin-table">
          <thead><tr><th>#</th><th>Tên dịch vụ</th><th>Mô tả</th><th>Giá</th><th>Thao tác</th></tr></thead><tbody>`;
        services.forEach(function (s, i) {
          html += `<tr>
            <td class="text-muted">${i + 1}</td>
            <td><strong>${s.name}</strong></td>
            <td class="text-muted">${s.description || "–"}</td>
            <td><span class="fw-600">${formatPrice(s.price)}</span></td>
            <td>
              <button class="btn-action me-1 btn-edit-service" data-id="${s.id}" title="Sửa"><i class="bi bi-pencil"></i></button>
              <button class="btn-action danger btn-delete-service" data-id="${s.id}" data-name="${s.name}" title="Xóa"><i class="bi bi-trash3"></i></button>
            </td>
          </tr>`;
        });
        html += '</tbody></table></div>';
        $("#servicesTableWrap").html(html);
      })
      .catch(function () {
        $("#servicesTableWrap").html('<div class="alert alert-danger">Không thể tải dịch vụ.</div>');
      });
  }

  // Mở modal Thêm
  $("#btnAddService").on("click", function () {
    $("#serviceFormTitle").text("Thêm dịch vụ");
    $("#serviceId").val("");
    $("#serviceForm")[0].reset();
    openModalWithFade("serviceFormModal");
  });

  // Mở modal Sửa
  $(document).on("click", ".btn-edit-service", function () {
    const id = $(this).data("id");
    ServicesAPI.getById(id)
      .then(function (s) {
        $("#serviceFormTitle").text("Chỉnh sửa dịch vụ");
        $("#serviceId").val(s.id);
        $("#serviceName").val(s.name);
        $("#serviceDesc").val(s.description || "");
        $("#servicePrice").val(s.price || "");
        openModalWithFade("serviceFormModal");
      });
  });

  // Validate & Save Service
  $("#serviceForm").validate({
    rules: {
      serviceName:  { required: true, minlength: 2 },
      servicePrice: { required: true, min: 0, number: true }
    },
    messages: {
      serviceName:  { required: "Vui lòng nhập tên dịch vụ", minlength: "Tối thiểu 2 ký tự" },
      servicePrice: { required: "Vui lòng nhập giá", min: "Giá phải >= 0" }
    },
    errorPlacement: function (error, element) { error.insertAfter(element); },
    highlight:   function (el) { $(el).addClass("error"); },
    unhighlight: function (el) { $(el).removeClass("error"); }
  });

  $("#btnSaveService").on("click", function () {
    if (!$("#serviceForm").valid()) return;

    const id = $("#serviceId").val();
    const data = {
      name:        $("#serviceName").val().trim(),
      description: $("#serviceDesc").val().trim(),
      price:       Number($("#servicePrice").val())
    };

    const $btn = $(this);
    const $sp  = $("#saveServiceSpinner");
    $btn.prop("disabled", true);
    $sp.removeClass("d-none");

    const apiCall = id ? ServicesAPI.update(id, data) : ServicesAPI.create(data);

    apiCall
      .then(function () {
        closeModal("serviceFormModal");
        loadServicesTable();
        loadDashboard();
        showToast(id ? "Cập nhật dịch vụ thành công!" : "Thêm dịch vụ thành công!");
      })
      .catch(function () {
        showToast("Thao tác thất bại. Thử lại sau.", "danger");
      })
      .finally(function () {
        $btn.prop("disabled", false);
        $sp.addClass("d-none");
      });
  });

  // Xóa Service
  $(document).on("click", ".btn-delete-service", function () {
    const id   = $(this).data("id");
    const name = $(this).data("name");
    $("#deleteMsg").text(`Xóa dịch vụ "${name}"?`);
    currentDeleteAction = function () {
      return ServicesAPI.delete(id).then(function () {
        loadServicesTable();
        loadDashboard();
        showToast("Đã xóa dịch vụ!");
      });
    };
    openModalWithFade("confirmDeleteModal");
  });

  // ==========================================
  // ========= TECHNICIANS CRUD ===============
  // ==========================================

  function loadTechniciansTable() {
    showLoading("#techniciansTableWrap");
    TechniciansAPI.getAll()
      .then(function (techs) {
        if (!techs || techs.length === 0) {
          $("#techniciansTableWrap").html('<p class="text-center text-muted py-4">Chưa có kỹ thuật viên nào.</p>');
          return;
        }
        let html = `<div class="table-responsive"><table class="admin-table">
          <thead><tr><th>#</th><th>Họ tên</th><th>Chuyên môn</th><th>KN (năm)</th><th>Đánh giá</th><th>SĐT</th><th>Thao tác</th></tr></thead><tbody>`;
        techs.forEach(function (t, i) {
          html += `<tr>
            <td class="text-muted">${i + 1}</td>
            <td><strong>${t.name}</strong></td>
            <td><span class="status-badge status-confirmed">${t.specialty || "–"}</span></td>
            <td>${t.experience || "–"}</td>
            <td><i class="bi bi-star-fill text-warning me-1"></i>${t.rating || "–"}</td>
            <td class="text-muted">${t.phone || "–"}</td>
            <td>
              <button class="btn-action me-1 btn-edit-tech" data-id="${t.id}" title="Sửa"><i class="bi bi-pencil"></i></button>
              <button class="btn-action danger btn-delete-tech" data-id="${t.id}" data-name="${t.name}" title="Xóa"><i class="bi bi-trash3"></i></button>
            </td>
          </tr>`;
        });
        html += '</tbody></table></div>';
        $("#techniciansTableWrap").html(html);
      })
      .catch(function () {
        $("#techniciansTableWrap").html('<div class="alert alert-danger">Không thể tải kỹ thuật viên.</div>');
      });
  }

  $("#btnAddTech").on("click", function () {
    $("#techFormTitle").text("Thêm kỹ thuật viên");
    $("#techId").val("");
    $("#techForm")[0].reset();
    openModalWithFade("techFormModal");
  });

  $(document).on("click", ".btn-edit-tech", function () {
    const id = $(this).data("id");
    TechniciansAPI.getById(id)
      .then(function (t) {
        $("#techFormTitle").text("Chỉnh sửa kỹ thuật viên");
        $("#techId").val(t.id);
        $("#techName").val(t.name);
        $("#techSpecialty").val(t.specialty || "");
        $("#techExp").val(t.experience || "");
        $("#techRating").val(t.rating || "");
        $("#techPhone").val(t.phone || "");
        openModalWithFade("techFormModal");
      });
  });

  $("#techForm").validate({
    rules: {
      techName:      { required: true, minlength: 2 },
      techSpecialty: { required: true }
    },
    messages: {
      techName:      { required: "Vui lòng nhập họ tên" },
      techSpecialty: { required: "Vui lòng nhập chuyên môn" }
    },
    errorPlacement: function (error, element) { error.insertAfter(element); },
    highlight:   function (el) { $(el).addClass("error"); },
    unhighlight: function (el) { $(el).removeClass("error"); }
  });

  $("#btnSaveTech").on("click", function () {
    if (!$("#techForm").valid()) return;

    const id = $("#techId").val();
    const data = {
      name:       $("#techName").val().trim(),
      specialty:  $("#techSpecialty").val().trim(),
      experience: Number($("#techExp").val()) || 0,
      rating:     Number($("#techRating").val()) || 5.0,
      phone:      $("#techPhone").val().trim()
    };

    const $btn = $(this);
    const $sp  = $("#saveTechSpinner");
    $btn.prop("disabled", true);
    $sp.removeClass("d-none");

    const apiCall = id ? TechniciansAPI.update(id, data) : TechniciansAPI.create(data);

    apiCall
      .then(function () {
        closeModal("techFormModal");
        loadTechniciansTable();
        loadDashboard();
        showToast(id ? "Cập nhật thành công!" : "Thêm kỹ thuật viên thành công!");
      })
      .catch(function () {
        showToast("Thao tác thất bại.", "danger");
      })
      .finally(function () {
        $btn.prop("disabled", false);
        $sp.addClass("d-none");
      });
  });

  $(document).on("click", ".btn-delete-tech", function () {
    const id   = $(this).data("id");
    const name = $(this).data("name");
    $("#deleteMsg").text(`Xóa kỹ thuật viên "${name}"?`);
    currentDeleteAction = function () {
      return TechniciansAPI.delete(id).then(function () {
        loadTechniciansTable();
        loadDashboard();
        showToast("Đã xóa kỹ thuật viên!");
      });
    };
    openModalWithFade("confirmDeleteModal");
  });

  // ==========================================
  // =========== BOOKINGS CRUD ================
  // ==========================================

  function loadBookingsTable(filterStatus) {
    showLoading("#bookingsTableWrap");
    BookingsAPI.getAll()
      .then(function (bookings) {
        allBookings = bookings;
        renderBookingsTable(filterStatus || "");
      })
      .catch(function () {
        $("#bookingsTableWrap").html('<div class="alert alert-danger">Không thể tải đặt lịch.</div>');
      });
  }

  function renderBookingsTable(filter) {
    let data = allBookings;
    if (filter) {
      data = data.filter(b => b.status === filter);
    }

    if (!data || data.length === 0) {
      $("#bookingsTableWrap").html('<p class="text-center text-muted py-4">Không có đặt lịch nào.</p>');
      return;
    }

    let html = `<div class="table-responsive"><table class="admin-table">
      <thead><tr><th>#</th><th>Khách hàng</th><th>Dịch vụ</th><th>Ngày hẹn</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>`;
    data.forEach(function (b, i) {
      html += `<tr>
        <td class="text-muted">${i + 1}</td>
        <td>
          <strong>${b.customerName || "–"}</strong><br>
          <small class="text-muted">${b.phone || ""}</small>
        </td>
        <td>${b.serviceName || "–"}</td>
        <td>${formatDate(b.bookingDate)}</td>
        <td><span class="status-badge status-${b.status || "pending"}">${statusLabel(b.status)}</span></td>
        <td>
          <button class="btn-action me-1 btn-view-booking" data-id="${b.id}" title="Chi tiết"><i class="bi bi-eye"></i></button>
          <button class="btn-action danger btn-delete-booking" data-id="${b.id}" data-name="${b.customerName || 'đặt lịch'}" title="Xóa"><i class="bi bi-trash3"></i></button>
        </td>
      </tr>`;
    });
    html += '</tbody></table></div>';
    $("#bookingsTableWrap").html(html);
  }

  // Filter status
  $("#filterStatus").on("change", function () {
    renderBookingsTable($(this).val());
  });

  // Xem chi tiết booking
  $(document).on("click", ".btn-view-booking", function () {
    const id = $(this).data("id");
    currentBookingId = id;

    BookingsAPI.getById(id)
      .then(function (b) {
        const body = `
          <div class="row g-2">
            <div class="col-6"><small class="text-muted">Khách hàng</small><p class="fw-bold mb-1">${b.customerName || "–"}</p></div>
            <div class="col-6"><small class="text-muted">Điện thoại</small><p class="mb-1">${b.phone || "–"}</p></div>
            <div class="col-12"><small class="text-muted">Địa chỉ</small><p class="mb-1">${b.address || "–"}</p></div>
            <div class="col-6"><small class="text-muted">Dịch vụ</small><p class="mb-1">${b.serviceName || "–"}</p></div>
            <div class="col-6"><small class="text-muted">Kỹ thuật viên</small><p class="mb-1">${b.technicianName || "Chưa phân công"}</p></div>
            <div class="col-6"><small class="text-muted">Ngày hẹn</small><p class="mb-1">${formatDate(b.bookingDate)}</p></div>
            <div class="col-6"><small class="text-muted">Ngày tạo</small><p class="mb-1">${formatDate(b.createdAt)}</p></div>
            ${b.note ? `<div class="col-12"><small class="text-muted">Ghi chú</small><p class="mb-1">${b.note}</p></div>` : ""}
          </div>`;

        $("#bookingDetailBody").html(body);

        // Populate status select
        const statuses = [
          { value: "pending",   label: "Chờ xử lý" },
          { value: "confirmed", label: "Đã xác nhận" },
          { value: "completed", label: "Hoàn thành" },
          { value: "cancelled", label: "Đã hủy" }
        ];
        let opts = statuses.map(s =>
          `<option value="${s.value}" ${b.status === s.value ? "selected" : ""}>${s.label}</option>`
        ).join("");
        $("#bookingStatusSelect").html(opts);

        openModalWithFade("bookingDetailModal");
      });
  });

  // Cập nhật trạng thái booking
  $("#btnUpdateBookingStatus").on("click", function () {
    if (!currentBookingId) return;
    const newStatus = $("#bookingStatusSelect").val();
    const $btn = $(this);
    $btn.prop("disabled", true).text("Đang lưu...");

    BookingsAPI.update(currentBookingId, { status: newStatus })
      .then(function () {
        closeModal("bookingDetailModal");
        loadBookingsTable($("#filterStatus").val());
        loadDashboard();
        showToast("Cập nhật trạng thái thành công!");
      })
      .catch(function () {
        showToast("Cập nhật thất bại.", "danger");
      })
      .finally(function () {
        $btn.prop("disabled", false).text("Cập nhật trạng thái");
      });
  });

  // Xóa Booking
  $(document).on("click", ".btn-delete-booking", function () {
    const id   = $(this).data("id");
    const name = $(this).data("name");
    $("#deleteMsg").text(`Xóa lịch của "${name}"?`);
    currentDeleteAction = function () {
      return BookingsAPI.delete(id).then(function () {
        loadBookingsTable($("#filterStatus").val());
        loadDashboard();
        showToast("Đã xóa đặt lịch!");
      });
    };
    openModalWithFade("confirmDeleteModal");
  });

  // ==========================================
  // CONFIRM DELETE handler
  // ==========================================
  $("#btnConfirmDelete").on("click", function () {
    if (!currentDeleteAction) return;
    const $btn = $(this);
    const $sp  = $("#deleteSpinner");

    $btn.prop("disabled", true);
    $sp.removeClass("d-none");

    currentDeleteAction()
      .catch(function () {
        showToast("Xóa thất bại. Thử lại.", "danger");
      })
      .finally(function () {
        $btn.prop("disabled", false);
        $sp.addClass("d-none");
        closeModal("confirmDeleteModal");
        currentDeleteAction = null;
      });
  });

  // ==========================================
  // INIT
  // ==========================================
  loadDashboard();
});
