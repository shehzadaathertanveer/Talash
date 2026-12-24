import api from './api.js';

export const placeService = {
  // nearby places within radius, with search / category / sort / pagination
  nearby: (params) => api.get('/places', { params }).then((res) => res.data.data),

  getById: (id) => api.get(`/places/${id}`).then((res) => res.data.data.place),

  mine: () => api.get('/places/mine').then((res) => res.data.data.items),

  create: (payload) => api.post('/places', payload).then((res) => res.data.data.place),

  remove: (id) => api.delete(`/places/${id}`).then((res) => res.data.data),

  // pulls nearby shops from OpenStreetMap into the local database (free, cached)
  importOsm: (payload) => api.post('/places/import-osm', payload).then((res) => res.data.data),

  reviews: (placeId, params) =>
    api.get(`/places/${placeId}/reviews`, { params }).then((res) => res.data.data),

  saveReview: (placeId, payload) =>
    api.post(`/places/${placeId}/reviews`, payload).then((res) => res.data.data),

  deleteReview: (placeId, reviewId) =>
    api.delete(`/places/${placeId}/reviews/${reviewId}`).then((res) => res.data.data),
};
