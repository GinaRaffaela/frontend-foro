import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ForumStoreService } from '../services/forum-store.service';
import { adminGuard, authGuard } from './auth.guard';

describe('Auth & Admin Guards', () => {
  let store: ForumStoreService;
  let router: Router;
  const route = {} as ActivatedRouteSnapshot;
  const state = {} as RouterStateSnapshot;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    });
    store = TestBed.inject(ForumStoreService);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('authGuard debe redirigir a /login si no hay usuario autenticado', () => {
    store.logout();
    const result = TestBed.runInInjectionContext(() => authGuard(route, state));
    expect(result instanceof UrlTree).toBeTrue();
    expect(router.serializeUrl(result as UrlTree)).toBe('/login');
  });

  it('authGuard debe permitir acceso cuando existe usuario autenticado', () => {
    store.login('ana@foro.test', 'Demo1234!');
    const result = TestBed.runInInjectionContext(() => authGuard(route, state));
    expect(result).toBeTrue();
  });

  it('adminGuard debe permitir acceso solo a usuarios con rol ADMIN', () => {
    store.login('admin@foro.test', 'Demo1234!');
    const adminResult = TestBed.runInInjectionContext(() => adminGuard(route, state));
    expect(adminResult).toBeTrue();
  });

  it('adminGuard debe redirigir a /foro para usuarios USER o visitantes', () => {
    store.login('ana@foro.test', 'Demo1234!');
    const userResult = TestBed.runInInjectionContext(() => adminGuard(route, state));
    expect(userResult instanceof UrlTree).toBeTrue();
    expect(router.serializeUrl(userResult as UrlTree)).toBe('/foro');

    store.logout();
    const guestResult = TestBed.runInInjectionContext(() => adminGuard(route, state));
    expect(guestResult instanceof UrlTree).toBeTrue();
    expect(router.serializeUrl(guestResult as UrlTree)).toBe('/foro');
  });
});
