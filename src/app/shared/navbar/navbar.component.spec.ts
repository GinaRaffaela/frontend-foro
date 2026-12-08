import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { ForumStoreService } from '../../core/services/forum-store.service';
import { NavbarComponent } from './navbar.component';

describe('NavbarComponent', () => {
  let store: ForumStoreService;
  let router: Router;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [NavbarComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
    store = TestBed.inject(ForumStoreService);
    router = TestBed.inject(Router);
  });

  it('debe renderizar enlaces según sesión y cerrar sesión redirigiendo a /login', () => {
    const fixture = TestBed.createComponent(NavbarComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Iniciar Sesión');

    store.login('admin@foro.test', 'Demo1234!');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Moderación y Admin');

    const syncSpy = spyOn(store, 'syncWithBackend');
    component.onSyncBackend();
    expect(syncSpy).toHaveBeenCalled();

    const navSpy = spyOn(router, 'navigate');
    component.onLogout();
    expect(store.getCurrentUser()).toBeNull();
    expect(navSpy).toHaveBeenCalledWith(['/login']);
  });
});
