const isLocalDev =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
  window.location.port === '4200';

export const API_CONFIG = {
  usersServiceUrl: isLocalDev ? 'http://localhost:8081/api' : '/api',
  forumServiceUrl: isLocalDev ? 'http://localhost:8082/api' : '/api',
  tokenStorageKey: 'foroduoc_jwt_token_v1'
};
