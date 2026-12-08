import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_CONFIG } from '../config/api.config';
import { ForumStoreService } from './forum-store.service';

describe('ForumStoreService', () => {
  let service: ForumStoreService;
  let httpMock: HttpTestingController;

  const flushInitialSync = (fail = true) => {
    const catReq = httpMock.match(`${API_CONFIG.forumServiceUrl}/categories`);
    catReq.forEach(r => {
      if (fail) {
        r.error(new ProgressEvent('error'), { status: 0 });
      } else {
        r.flush([
          { id: 1, name: 'Tecnologia', description: 'Tech' },
          { id: 2, name: 'Videojuegos', description: 'Games' },
          { id: 3, name: 'Ciencia', description: 'Science' },
          { id: 4, name: 'Deportes', description: 'Sports' },
          { id: 5, name: 'Cine y series', description: 'Movies' }
        ]);
      }
    });

    const topicsReq = httpMock.match(`${API_CONFIG.forumServiceUrl}/topics?page=0&size=100`);
    topicsReq.forEach(r => {
      if (fail) {
        r.error(new ProgressEvent('error'), { status: 0 });
      } else {
        r.flush({
          content: [
            {
              id: 10,
              title: 'Tema API',
              content: 'Contenido desde backend Oracle',
              authorId: 1,
              categoryId: 1,
              createdAt: '2026-11-20T10:00:00Z'
            }
          ],
          totalElements: 1
        });
      }
    });
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), ForumStoreService]
    });
    service = TestBed.inject(ForumStoreService);
    httpMock = TestBed.inject(HttpTestingController);
    flushInitialSync(true);
  });

  afterEach(() => {
    httpMock.match(() => true).forEach(r => {
      if (!r.cancelled) r.flush(null);
    });
    localStorage.clear();
  });

  it('debe inicializar las 5 categorías, 3 usuarios, 5 temas y 4 comentarios demo', () => {
    expect(service.getCategories().length).toBe(5);
    expect(service.getUsers().length).toBe(3);
    expect(service.getTopics().length).toBe(5);
    expect(service.getAllComments().length).toBe(4);
    expect(service.getUserById(1)?.role).toBe('ADMIN');
    expect(service.getCategoryById(1)?.name).toBe('Tecnologia');
    expect(service.getTopicById(1)?.title).toContain('Spring Boot');
    expect(service.getTopicCountByCategory(1)).toBeGreaterThan(0);
    expect(service.getCommentCountByTopic(1)).toBeGreaterThan(0);
    expect(service.getCommentsByTopic(1).length).toBeGreaterThan(0);
  });

  it('debe sincronizar categorías, temas, comentarios y usuario autenticado desde el backend', () => {
    localStorage.setItem(API_CONFIG.tokenStorageKey, 'jwt-admin-token');
    service.syncWithBackend();

    flushInitialSync(false);

    const commentsReq = httpMock.expectOne(
      `${API_CONFIG.forumServiceUrl}/topics/10/comments?page=0&size=100`
    );
    commentsReq.flush({
      content: [
        {
          id: 50,
          topicId: 10,
          authorId: 2,
          content: 'Comentario API',
          createdAt: '2026-11-20T12:00:00Z'
        }
      ],
      totalElements: 1
    });

    const meReq = httpMock.expectOne(`${API_CONFIG.usersServiceUrl}/users/me`);
    meReq.flush({ id: 1, displayName: 'Admin API', email: 'admin@foro.test', role: 'ADMIN' });

    const usersReq = httpMock.expectOne(`${API_CONFIG.usersServiceUrl}/users?page=0&size=100`);
    usersReq.flush({
      content: [
        { id: 1, displayName: 'Admin API', email: 'admin@foro.test', role: 'ADMIN' },
        { id: 2, displayName: 'Ana API', email: 'ana@foro.test', role: 'USER' }
      ],
      totalElements: 2
    });

    expect(service.getCurrentUser()?.displayName).toBe('Admin API');
    expect(service.getTopics()[0].id).toBe(10);
    expect(service.getCommentsByTopic(10).length).toBe(1);
    expect(service.getUsers().length).toBe(2);
  });

  it('debe manejar inicio de sesión local (éxito, errores y cuenta suspendida) y logout', () => {
    expect(service.login('noexiste@foro.test', 'Demo1234!').ok).toBeFalse();
    expect(service.login('ana@foro.test', 'Incorrecta1!').ok).toBeFalse();

    const ok = service.login('admin@foro.test', 'Demo1234');
    expect(ok.ok).toBeTrue();
    expect(service.getCurrentUser()?.role).toBe('ADMIN');

    // Suspender a Ana y verificar rechazo
    service.adminToggleUserStatus(2);
    service.logout();
    expect(service.getCurrentUser()).toBeNull();
    expect(service.login('ana@foro.test', 'Demo1234!').ok).toBeFalse();
  });

  it('debe autenticar vía API en loginWithApi y caer a respaldo local si backend está caído', async () => {
    const promiseApi = service.loginWithApi('ana@foro.test', 'Demo1234!');
    const reqApi = httpMock.expectOne(`${API_CONFIG.usersServiceUrl}/auth/login`);
    reqApi.flush({
      accessToken: 'jwt-ana',
      tokenType: 'Bearer',
      expiresIn: 900,
      user: { id: 2, displayName: 'Ana Torres', email: 'ana@foro.test', role: 'USER' }
    });
    const resApi = await promiseApi;
    expect(resApi.ok).toBeTrue();
    expect(localStorage.getItem(API_CONFIG.tokenStorageKey)).toBe('jwt-ana');

    // Error 401
    const promise401 = service.loginWithApi('otro@foro.test', 'WrongPass1!');
    const req401 = httpMock.expectOne(`${API_CONFIG.usersServiceUrl}/auth/login`);
    req401.flush({ detail: 'Credenciales inválidas' }, { status: 401, statusText: 'Unauthorized' });
    const res401 = await promise401;
    expect(res401.ok).toBeFalse();

    // Error de red status 0 -> fallback local
    const promiseOffline = service.loginWithApi('luis@foro.test', 'Demo1234!');
    const reqOffline = httpMock.expectOne(`${API_CONFIG.usersServiceUrl}/auth/login`);
    reqOffline.error(new ProgressEvent('error'), { status: 0 });
    const resOffline = await promiseOffline;
    expect(resOffline.ok).toBeTrue();
    expect(service.getCurrentUser()?.email).toBe('luis@foro.test');
  });

  it('debe registrar usuarios vía API, manejar conflictos y respaldo local', async () => {
    // Registro API exitoso
    const promiseOk = service.registerUserWithApi({
      displayName: 'Nuevo Usuario',
      email: 'nuevo@foro.test',
      password: 'Password123!',
      bio: 'Bio de prueba',
      favoriteCategoryId: 2
    });
    const regReq = httpMock.expectOne(`${API_CONFIG.usersServiceUrl}/auth/register`);
    regReq.flush({ id: 99, displayName: 'Nuevo Usuario', email: 'nuevo@foro.test', role: 'USER' });

    await Promise.resolve();
    const loginReq = httpMock.expectOne(`${API_CONFIG.usersServiceUrl}/auth/login`);
    loginReq.flush({
      accessToken: 'jwt-nuevo',
      tokenType: 'Bearer',
      expiresIn: 900,
      user: { id: 99, displayName: 'Nuevo Usuario', email: 'nuevo@foro.test', role: 'USER' }
    });
    const resOk = await promiseOk;
    expect(resOk.ok).toBeTrue();

    // Error 409 duplicado desde API
    const promise409 = service.registerUserWithApi({
      displayName: 'Duplicado',
      email: 'nuevo@foro.test',
      password: 'Password123!'
    });
    const req409 = httpMock.expectOne(`${API_CONFIG.usersServiceUrl}/auth/register`);
    req409.flush({}, { status: 409, statusText: 'Conflict' });
    const res409 = await promise409;
    expect(res409.ok).toBeFalse();

    // Registro offline fallback y duplicado local
    const promiseOffline = service.registerUserWithApi({
      displayName: 'Offline User',
      email: 'offline@foro.test',
      password: 'Password123!'
    });
    const reqOff = httpMock.expectOne(`${API_CONFIG.usersServiceUrl}/auth/register`);
    reqOff.error(new ProgressEvent('error'), { status: 0 });
    const resOff = await promiseOffline;
    expect(resOff.ok).toBeTrue();

    expect(
      service.registerUser({
        displayName: 'Offline Duplicado',
        email: 'offline@foro.test',
        password: 'Password123!'
      }).ok
    ).toBeFalse();
  });

  it('debe recuperar contraseña y actualizar perfil validando duplicados', () => {
    expect(service.recoverPassword('noexiste@foro.test', 'NuevaClave1!').ok).toBeFalse();

    service.login('ana@foro.test', 'Demo1234!');
    localStorage.setItem(API_CONFIG.tokenStorageKey, 'jwt-ana');
    const rec = service.recoverPassword('ana@foro.test', 'NuevaClave1!');
    expect(rec.ok).toBeTrue();
    const putRec = httpMock.expectOne(`${API_CONFIG.usersServiceUrl}/users/2`);
    expect(putRec.request.method).toBe('PUT');
    putRec.flush({});

    expect(
      service.updateProfile(999, {
        displayName: 'X',
        email: 'x@foro.test',
        bio: 'Bio larga de prueba',
        favoriteCategoryId: 1
      }).ok
    ).toBeFalse();

    // Correo ya usado por otro usuario
    expect(
      service.updateProfile(2, {
        displayName: 'Ana',
        email: 'admin@foro.test',
        bio: 'Bio larga de prueba',
        favoriteCategoryId: 1
      }).ok
    ).toBeFalse();

    const upd = service.updateProfile(2, {
      displayName: 'Ana Editada',
      email: 'ana@foro.test',
      bio: 'Bio actualizada de prueba',
      favoriteCategoryId: 3,
      newPassword: 'Password99!'
    });
    expect(upd.ok).toBeTrue();
    expect(service.getCurrentUser()?.displayName).toBe('Ana Editada');
    const putUpd = httpMock.expectOne(`${API_CONFIG.usersServiceUrl}/users/2`);
    putUpd.flush({ id: 2, displayName: 'Ana Editada', email: 'ana@foro.test', role: 'USER' });
  });

  it('debe gestionar usuarios y categorías desde ADMIN', () => {
    service.login('admin@foro.test', 'Demo1234!');

    // Usuarios ADMIN
    expect(
      service.adminCreateUser({
        displayName: 'Admin Dup',
        email: 'admin@foro.test',
        password: 'Password1!',
        role: 'USER'
      }).ok
    ).toBeFalse();

    const createAdmin = service.adminCreateUser({
      displayName: 'Segundo Admin',
      email: 'admin2@foro.test',
      password: 'Password1!',
      role: 'ADMIN'
    });
    expect(createAdmin.ok).toBeTrue();
    const postReg = httpMock.expectOne(`${API_CONFIG.usersServiceUrl}/auth/register`);
    postReg.flush({ id: 10, displayName: 'Segundo Admin', email: 'admin2@foro.test', role: 'USER' });
    const putRoleCreated = httpMock.expectOne(`${API_CONFIG.usersServiceUrl}/users/10/role`);
    putRoleCreated.flush({ id: 10, displayName: 'Segundo Admin', email: 'admin2@foro.test', role: 'ADMIN' });

    expect(service.adminUpdateUserRole(999, 'ADMIN').ok).toBeFalse();
    expect(service.adminUpdateUserRole(2, 'ADMIN').ok).toBeTrue();
    expect(service.adminUpdateUserRole(1, 'ADMIN').ok).toBeTrue();

    expect(service.adminToggleUserStatus(999).ok).toBeFalse();
    expect(service.adminToggleUserStatus(1).ok).toBeFalse();
    expect(service.adminToggleUserStatus(2).ok).toBeTrue();

    expect(service.adminDeleteUser(1).ok).toBeFalse();
    expect(service.adminDeleteUser(999).ok).toBeFalse();
    expect(service.adminDeleteUser(3).ok).toBeTrue();

    // Categorías ADMIN
    expect(
      service.createCategory({ name: 'Tecnologia', description: 'Dup', icon: 'bi-cpu', badgeColor: 'primary' }).ok
    ).toBeFalse();
    expect(service.deleteCategory(1).ok).toBeFalse(); // mínimo 5 categorías

    const newCat = service.createCategory({
      name: 'Inteligencia Artificial',
      description: 'Modelos y ML',
      icon: 'bi-cpu',
      badgeColor: 'primary'
    });
    expect(newCat.ok).toBeTrue();
    const catPost = httpMock.expectOne(`${API_CONFIG.forumServiceUrl}/categories`);
    catPost.flush({ id: 6, name: 'Inteligencia Artificial', description: 'Modelos y ML' });

    expect(service.deleteCategory(1).ok).toBeFalse(); // tiene temas asociados
    expect(service.deleteCategory(999).ok).toBeFalse();
    expect(service.deleteCategory(6).ok).toBeTrue();
  });

  it('debe ejecutar CRUD y moderación de temas y comentarios respetando permisos', () => {
    // Visitante no puede crear tema ni comentar
    service.logout();
    expect(service.createTopic({ title: 'Test', content: 'Contenido largo', categoryId: 1, tags: [] }).ok).toBeFalse();
    expect(service.addComment(1, 'Comentario sin sesion').ok).toBeFalse();

    // Usuario normal (Ana, id 2)
    service.login('ana@foro.test', 'Demo1234!');
    const createdTopic = service.createTopic({
      title: 'Nuevo Tema Angular',
      content: 'Contenido detallado para pruebas unitarias',
      categoryId: 1,
      tags: ['Angular']
    });
    expect(createdTopic.ok).toBeTrue();
    const topicId = createdTopic.topic!.id;
    const postTopic = httpMock.expectOne(`${API_CONFIG.forumServiceUrl}/topics`);
    postTopic.flush({
      id: topicId,
      title: 'Nuevo Tema Angular',
      content: 'Contenido detallado para pruebas unitarias',
      authorId: 2,
      categoryId: 1,
      createdAt: '2026-12-08T10:00:00Z'
    });

    // No puede editar/borrar tema ajeno ni banear
    expect(service.updateTopic(999, { title: 'X', content: 'X', categoryId: 1, tags: [] }).ok).toBeFalse();
    expect(service.updateTopic(2, { title: 'Ajeno', content: 'Ajeno', categoryId: 2, tags: [] }).ok).toBeFalse();
    expect(service.deleteTopic(2).ok).toBeFalse();
    expect(service.deleteTopic(999).ok).toBeFalse();
    expect(service.toggleBanTopic(topicId, 'Spam').ok).toBeFalse();

    // Puede editar su propio tema
    expect(
      service.updateTopic(topicId, {
        title: 'Tema Editado',
        content: 'Contenido actualizado correctamente',
        categoryId: 1,
        tags: []
      }).ok
    ).toBeTrue();

    // Comentarios como USER
    expect(service.addComment(999, 'No existe tema').ok).toBeFalse();
    const addedComment = service.addComment(topicId, 'Mi comentario unitario');
    expect(addedComment.ok).toBeTrue();
    const commentId = addedComment.comment!.id;
    const postComment = httpMock.expectOne(`${API_CONFIG.forumServiceUrl}/topics/${topicId}/comments`);
    postComment.flush({
      id: commentId,
      topicId,
      authorId: 2,
      content: 'Mi comentario unitario',
      createdAt: '2026-12-08T10:05:00Z'
    });

    expect(service.updateComment(999, 'X').ok).toBeFalse();
    expect(service.updateComment(1, 'Ajeno').ok).toBeFalse();
    expect(service.updateComment(commentId, 'Comentario editado').ok).toBeTrue();
    expect(service.deleteComment(1).ok).toBeFalse();
    expect(service.deleteComment(999).ok).toBeFalse();
    expect(service.toggleBanComment(commentId, 'Spam').ok).toBeFalse();

    // Moderación como ADMIN
    service.login('admin@foro.test', 'Demo1234!');
    expect(service.toggleBanTopic(999, 'X').ok).toBeFalse();
    expect(service.toggleBanTopic(topicId, 'Incumple normas').ok).toBeTrue();
    expect(service.addComment(topicId, 'No debería comentar en baneado').ok).toBeFalse();
    expect(service.toggleBanTopic(topicId, 'Restaurado').ok).toBeTrue();

    expect(service.toggleBanComment(999, 'X').ok).toBeFalse();
    expect(service.toggleBanComment(commentId, 'Lenguaje inadecuado').ok).toBeTrue();
    expect(service.toggleBanComment(commentId, 'Restaurado').ok).toBeTrue();

    expect(service.deleteComment(commentId).ok).toBeTrue();
    expect(service.deleteTopic(topicId).ok).toBeTrue();
  });

  it('debe restaurar datos demo con resetToDemoData', () => {
    service.login('admin@foro.test', 'Demo1234!');
    service.resetToDemoData();
    flushInitialSync(true);
    expect(service.getCategories().length).toBe(5);
    expect(service.getUsers().length).toBe(3);
  });
});
