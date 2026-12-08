import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ForumStoreService } from '../../core/services/forum-store.service';
import { AdminPanelComponent } from './admin-panel.component';

describe('AdminPanelComponent', () => {
  let store: ForumStoreService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [AdminPanelComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
    store = TestBed.inject(ForumStoreService);
    store.login('admin@foro.test', 'Demo1234!');
  });

  it('debe moderar temas y comentarios, administrar usuarios y categorías', () => {
    const fixture = TestBed.createComponent(AdminPanelComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    // Helpers
    expect(component.getCategoryName(1)).toBe('Tecnologia');
    expect(component.getCategoryName(999)).toBe('General');
    expect(component.getCategoryTopicCount(1)).toBeGreaterThan(0);
    expect(component.getAuthorName(1)).toBe('Administrador Foro');
    expect(component.getAuthorName(999)).toContain('999');

    // Moderación de temas y comentarios
    component.onBanTopic(1);
    expect(component.feedbackMessage).toContain('baneado');
    component.onBanComment(1);
    expect(component.feedbackMessage).toContain('baneado');
    component.onDeleteComment(4);
    expect(component.feedbackMessage).toContain('eliminado');
    component.onDeleteTopic(5);
    expect(component.feedbackMessage).toContain('eliminados');

    // Gestión de usuarios (inválido + válido + rol + suspender + eliminar)
    component.activeTab = 'usuarios';
    component.onCreateUser();
    expect(component.userSubmitted).toBeTrue();

    component.userForm.setValue({
      displayName: 'Moderador Nuevo',
      email: 'mod@foro.test',
      role: 'USER',
      password: 'Password2026!'
    });
    component.onCreateUser();
    expect(component.feedbackMessage).toContain('creado');

    const createdUser = component.users.find(u => u.email === 'mod@foro.test')!;
    component.onChangeRole(createdUser.id, 'ADMIN');
    expect(component.feedbackMessage).toContain('ADMIN');
    component.onToggleUserActive(createdUser.id);
    expect(component.feedbackMessage).toContain('suspendida');
    component.onDeleteUser(createdUser.id);
    expect(component.feedbackMessage).toContain('eliminado');

    // Gestión de categorías (inválido + crear + eliminar)
    component.activeTab = 'categorias';
    component.onCreateCategory();
    expect(component.catSubmitted).toBeTrue();

    component.categoryForm.setValue({
      name: 'Ciberseguridad',
      description: 'Seguridad informática, criptografía y redes.',
      icon: 'bi-lightbulb-fill',
      badgeColor: 'primary'
    });
    component.onCreateCategory();
    expect(component.feedbackMessage).toContain('Ciberseguridad');

    const createdCat = component.categories.find(c => c.name === 'Ciberseguridad')!;
    component.onDeleteCategory(createdCat.id);
    expect(component.feedbackMessage).toContain('eliminada');

    // Bitácora
    component.activeTab = 'bitacora';
    fixture.detectChanges();
    expect(component.logs.length).toBeGreaterThan(0);
  });
});
