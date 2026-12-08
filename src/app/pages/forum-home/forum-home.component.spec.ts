import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ForumStoreService } from '../../core/services/forum-store.service';
import { ForumHomeComponent } from './forum-home.component';

describe('ForumHomeComponent', () => {
  let store: ForumStoreService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [ForumHomeComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
    store = TestBed.inject(ForumStoreService);
  });

  it('debe filtrar por categoría, palabra clave, ordenamiento y ocultar baneados a visitantes', () => {
    const fixture = TestBed.createComponent(ForumHomeComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    expect(component.categories.length).toBe(5);
    expect(component.filteredTopics.length).toBe(5);

    // Filtrar por categoría y volver a quitar filtro (toggle)
    component.selectCategory(1);
    expect(component.selectedCategoryId).toBe(1);
    expect(component.filteredTopics.every(t => t.categoryId === 1)).toBeTrue();
    component.selectCategory(1);
    expect(component.selectedCategoryId).toBe(0);

    // Buscar por palabra clave
    component.searchQuery = 'Spring';
    expect(component.filteredTopics.length).toBe(1);
    component.searchQuery = '';

    // Ordenamientos
    component.sortBy = 'comments';
    expect(component.filteredTopics.length).toBe(5);
    component.sortBy = 'recent';
    expect(component.filteredTopics.length).toBe(5);
    component.sortBy = 'Pinned';
    expect(component.filteredTopics[0].pinned).toBeTrue();

    // Helpers
    expect(component.getCategoryName(1)).toBe('Tecnologia');
    expect(component.getCategoryName(999)).toBe('General');
    expect(component.getCategoryTopicCount(1)).toBeGreaterThan(0);
    expect(component.getCommentCount(1)).toBeGreaterThan(0);
    expect(component.getAuthorName(1)).toBe('Administrador Foro');
    expect(component.getAuthorName(999)).toContain('999');
    expect(component.getAuthorRole(1)).toBe('ADMIN');
    expect(component.getAuthorRole(999)).toBe('USER');

    // Tema baneado: oculto a visitantes, visible para ADMIN
    store.login('admin@foro.test', 'Demo1234!');
    store.toggleBanTopic(4, 'Spam');
    fixture.detectChanges();
    expect(component.filteredTopics.some(t => t.id === 4)).toBeTrue();

    component.showBannedTopics = false;
    expect(component.filteredTopics.some(t => t.id === 4)).toBeFalse();

    store.logout();
    fixture.detectChanges();
    expect(component.filteredTopics.some(t => t.id === 4)).toBeFalse();
  });
});
