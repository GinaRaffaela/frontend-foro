import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { ForumStoreService } from '../../core/services/forum-store.service';
import { TopicDetailComponent } from './topic-detail.component';

describe('TopicDetailComponent', () => {
  let store: ForumStoreService;
  let router: Router;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [TopicDetailComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '1' }) } }
        }
      ]
    }).compileComponents();
    store = TestBed.inject(ForumStoreService);
    router = TestBed.inject(Router);
  });

  it('debe cargar el tema, gestionar comentarios, permisos y moderación como ADMIN', () => {
    const fixture = TestBed.createComponent(TopicDetailComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    expect(component.topic?.id).toBe(1);
    expect(component.comments.length).toBeGreaterThan(0);
    expect(component.canModifyTopic()).toBeFalse();
    expect(component.canModifyComment(component.comments[0])).toBeFalse();
    expect(component.getCategoryName(1)).toBe('Tecnologia');
    expect(component.getCategoryName(999)).toBe('General');
    expect(component.getAuthorName(1)).toBe('Administrador Foro');
    expect(component.getAuthorName(999)).toContain('999');
    expect(component.getAuthorRole(1)).toBe('ADMIN');
    expect(component.getAuthorRole(999)).toBe('USER');

    // Login como ADMIN
    store.login('admin@foro.test', 'Demo1234!');
    fixture.detectChanges();
    expect(component.canModifyTopic()).toBeTrue();
    expect(component.canModifyComment(component.comments[0])).toBeTrue();

    // Agregar comentario inválido y luego válido
    component.onAddComment();
    expect(component.commentSubmitted).toBeTrue();

    component.commentForm.setValue({ content: 'Comentario desde prueba unitaria' });
    component.onAddComment();
    expect(component.actionNotice).toContain('publicado');

    // Editar comentario (texto corto ignorado y texto válido guardado)
    const target = component.comments[component.comments.length - 1];
    component.startEditComment(target);
    component.editingCommentText = 'abc';
    component.saveEditComment(target.id);
    expect(component.editingCommentId).toBe(target.id);

    component.editingCommentText = 'Comentario editado correctamente';
    component.saveEditComment(target.id);
    expect(component.editingCommentId).toBeNull();

    // Banear y eliminar comentario
    component.onToggleBanComment(target);
    expect(component.actionNotice).toContain('baneado');
    component.onDeleteComment(target.id);
    expect(component.actionNotice).toContain('eliminado');

    // Banear y eliminar tema
    component.onToggleBanTopic();
    expect(component.topic?.banned).toBeTrue();

    const navSpy = spyOn(router, 'navigate');
    component.onDeleteTopic();
    expect(navSpy).toHaveBeenCalledWith(['/foro']);
  });
});
