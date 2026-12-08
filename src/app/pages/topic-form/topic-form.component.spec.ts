import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { ForumStoreService } from '../../core/services/forum-store.service';
import { TopicFormComponent } from './topic-form.component';

describe('TopicFormComponent', () => {
  let store: ForumStoreService;
  let router: Router;

  const setup = async (idParam: string | null) => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [TopicFormComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap(idParam ? { id: idParam } : {}) } }
        }
      ]
    }).compileComponents();
    store = TestBed.inject(ForumStoreService);
    router = TestBed.inject(Router);
  };

  it('debe validar y crear un nuevo tema en modo creación', async () => {
    await setup(null);
    store.login('ana@foro.test', 'Demo1234!');
    const navSpy = spyOn(router, 'navigate');

    const fixture = TestBed.createComponent(TopicFormComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    // Inválido
    component.onSubmit();
    expect(component.isInvalid('title')).toBeTrue();

    // Válido
    component.topicForm.setValue({
      title: 'Tema de Pruebas Karma',
      categoryId: 1,
      tagsInput: 'Angular, Karma, SonarQube',
      content: 'Contenido detallado del nuevo tema de pruebas unitarias.'
    });
    component.topicForm.markAllAsTouched();
    expect(component.isValid('title')).toBeTrue();

    component.onSubmit();
    expect(navSpy).toHaveBeenCalled();

    // Error si no está autenticado
    store.logout();
    component.onSubmit();
    expect(component.errorMessage).toContain('iniciar sesión');
  });

  it('debe cargar tema existente en modo edición y redirigir si no existe', async () => {
    await setup('1');
    store.login('ana@foro.test', 'Demo1234!');
    const navSpy = spyOn(router, 'navigate');

    const fixture = TestBed.createComponent(TopicFormComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    expect(component.isEditMode).toBeTrue();
    expect(component.topicForm.get('title')?.value).toContain('Spring Boot');

    component.topicForm.patchValue({ title: 'Spring Boot Editado' });
    component.onSubmit();
    expect(navSpy).toHaveBeenCalledWith(['/foro/tema', 1]);
  });

  it('debe redirigir a /foro si el ID a editar no existe', async () => {
    await setup('999');
    const navSpy = spyOn(router, 'navigate');
    const fixture = TestBed.createComponent(TopicFormComponent);
    fixture.detectChanges();
    expect(navSpy).toHaveBeenCalledWith(['/foro']);
  });
});
