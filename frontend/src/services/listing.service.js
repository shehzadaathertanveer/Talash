import api from './api.js';

export const listingService = {
  list: (params) => api.get('/listings', { params }).then((res) => res.data.data),

  mine: () => api.get('/listings/mine').then((res) => res.data.data.items),

  create: (payload) => api.post('/listings', payload).then((res) => res.data.data.listing),

  remove: (id) => api.delete(`/listings/${id}`).then((res) => res.data.data),
};
