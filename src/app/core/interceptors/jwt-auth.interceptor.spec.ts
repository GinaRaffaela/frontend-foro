import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_CONFIG } from '../config/api.config';
import { jwtAuthInterceptor } from './jwt-auth.interceptor';

describe('jwtAuthInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([jwtAuthInterceptor])),
        provideHttpClientTesting()
      ]
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('debe adjuntar Authorization Bearer al llamar a users-service con token guardado', () => {
    localStorage.setItem(API_CONFIG.tokenStorageKey, 'fake-jwt-token');
    http.get(`${API_CONFIG.usersServiceUrl}/users/me`).subscribe();

    const req = httpMock.expectOne(`${API_CONFIG.usersServiceUrl}/users/me`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer fake-jwt-token');
    req.flush({});
  });

  it('debe adjuntar Authorization Bearer al llamar a forum-service con token guardado', () => {
    localStorage.setItem(API_CONFIG.tokenStorageKey, 'fake-jwt-token');
    http.get(`${API_CONFIG.forumServiceUrl}/topics`).subscribe();

    const req = httpMock.expectOne(`${API_CONFIG.forumServiceUrl}/topics`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer fake-jwt-token');
    req.flush({});
  });

  it('no debe adjuntar Authorization si no hay token o la URL es externa', () => {
    http.get(`${API_CONFIG.usersServiceUrl}/users/me`).subscribe();
    const reqNoToken = httpMock.expectOne(`${API_CONFIG.usersServiceUrl}/users/me`);
    expect(reqNoToken.request.headers.has('Authorization')).toBeFalse();
    reqNoToken.flush({});

    localStorage.setItem(API_CONFIG.tokenStorageKey, 'fake-jwt-token');
    http.get('https://external.example.com/data').subscribe();
    const reqExternal = httpMock.expectOne('https://external.example.com/data');
    expect(reqExternal.request.headers.has('Authorization')).toBeFalse();
    reqExternal.flush({});
  });
});
