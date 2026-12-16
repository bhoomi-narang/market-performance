import api from "../api";

function extractResults(response) {
  return response.data.results ?? response.data;
}

export const performanceService = {
  async getRegions() {
    const response = await api.get("regions/");
    return extractResults(response);
  },

  async getVessels() {
    const response = await api.get("vessels/");
    return extractResults(response);
  },

  async getPerformance(params = {}) {
    const response = await api.get("performance/", {
      params,
    });

    return extractResults(response);
  },

  async createPerformance(data) {
    const response = await api.post(
      "performance/",
      data
    );

    return response.data;
  },

  async createRegion(data) {
    const response = await api.post(
      "regions/",
      data
    );

    return response.data;
  },

  async updateRegion(id, data) {
    const response = await api.patch(
      `regions/${id}/`,
      data
    );

    return response.data;
  },

  async deleteRegion(id) {
    return api.delete(`regions/${id}/`);
  },

  async createVessel(data) {
    const response = await api.post(
      "vessels/",
      data
    );

    return response.data;
  },

  async updateVessel(id, data) {
    const response = await api.patch(
      `vessels/${id}/`,
      data
    );

    return response.data;
  },

  async deleteVessel(id) {
    return api.delete(`vessels/${id}/`);
  },

  async getVesselDashboard(params) {
    const response = await api.get(
      "dashboard/vessel/",
      { params }
    );

    return response.data;
  },

  async getAggregatedDashboard(params = {}) {
    const response = await api.get(
      "dashboard/aggregated/",
      { params }
    );

    return response.data;
  },
};