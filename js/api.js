/**
 * api.js – Tất cả các lời gọi API sử dụng fetch + Promise
 */

const BASE_URL = "https://6a11d0063e35d0f37ee3b5f5.mockapi.io/api"; /*Url với resouce servicecs và booking*/
const BASE_URL_Ext = "https://6a058e93aa826ca75c0a24e2.mockapi.io/api/ext"; /*Url bổ sung cho technicians*/

// ==========================================
// GENERIC FETCH HELPER (fetch + Promise)
// ==========================================

/**
 * Hàm gọi API tổng quát – trả về Promise
 * @param {string} endpoint - đường dẫn API
 * @param {object} options  - fetch options (method, body, ...)
 */
function apiCall(endpoint, options = {}) {
  const defaultOptions = {
    headers: { "Content-Type": "application/json" }
  };
  const mergedOptions = Object.assign({}, defaultOptions, options);

  return fetch(BASE_URL + endpoint, mergedOptions)
    .then(function (response) {
      if (!response.ok) {
        throw new Error("Lỗi API: " + response.status + " " + response.statusText);
      }
      return response.json();
    })
    .catch(function (error) {
      console.error("API Error:", error.message);
      throw error;
    });
}
function apiExtCall(endpoint, options = {}) {
    const defaultOptions = {
        headers: { "Content-Type": "application/json" }
    };
    const mergedOptions = Object.assign({}, defaultOptions, options);

    return fetch(BASE_URL_Ext + endpoint, mergedOptions)
        .then(function (response) {
            if (!response.ok) {
                throw new Error("Lỗi API: " + response.status + " " + response.statusText);
            }
            return response.json();
        })
        .catch(function (error) {
            console.error("API Error:", error.message);
            throw error;
        });
}
// ==========================================
// SERVICES API
// ==========================================

const ServicesAPI = {
  getAll: function () {
    return apiCall("/services");
  },
  getById: function (id) {
    return apiCall("/services/" + id);
  },
  create: function (data) {
    return apiCall("/services", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },
  update: function (id, data) {
    return apiCall("/services/" + id, {
      method: "PUT",
      body: JSON.stringify(data)
    });
  },
  delete: function (id) {
    return apiCall("/services/" + id, {
      method: "DELETE"
    });
  }
};

// ==========================================
// TECHNICIANS API
// ==========================================

const TechniciansAPI = {
  getAll: function () {
        return apiExtCall("/technicians");
  },
  getById: function (id) {
      return apiExtCall("/technicians/" + id);
  },
  create: function (data) {
      return apiExtCall("/technicians", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },
  update: function (id, data) {
      return apiExtCall("/technicians/" + id, {
      method: "PUT",
      body: JSON.stringify(data)
    });
  },
  delete: function (id) {
      return apiExtCall("/technicians/" + id, {
      method: "DELETE"
    });
  }
};

// ==========================================
// BOOKINGS API
// ==========================================

const BookingsAPI = {
  getAll: function () {
    return apiCall("/booking");
  },
  getById: function (id) {
    return apiCall("/booking/" + id);
  },
  create: function (data) {
    return apiCall("/booking", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },
  update: function (id, data) {
    return apiCall("/booking/" + id, {
      method: "PUT",
      body: JSON.stringify(data)
    });
  },
  delete: function (id) {
    return apiCall("/booking/" + id, {
      method: "DELETE"
    });
  }
};
