/**
 * Composición de dependencias (Composition Root).
 * Aquí y SOLO aquí se decide qué implementación concreta usa cada caso de uso.
 */
import {
  GetCurrentUser,
  LoginUser,
  LogoutUser,
  RegisterUser,
  RequestPasswordReset,
  SendWhatsappCode,
  VerifyWhatsappCode,
} from '@/application/use-cases/authUseCases';
import {
  ChangeAvailability,
  FindNearbyProperties,
  FindPropertiesInMapArea,
  GetMyProperties,
  CompareProperties,
  EditMyProperty,
  GetPropertyDetail,
  GetWhatsAppLink,
  PublishProperty,
  SearchProperties,
} from '@/application/use-cases/propertyUseCases';
import {
  AdminUseCases,
  GetMyInquiries,
  GetMyRoleRequests,
  GetReceivedInquiries,
  ReplyInquiry,
  RequestSellerRole,
  SendInquiry,
} from '@/application/use-cases/workflowUseCases';
import type { AuthRepository } from '@/domain/repositories/AuthRepository';
import type { PropertyRepository } from '@/domain/repositories/PropertyRepository';
import type {
  AdminRepository,
  InquiryRepository,
  RoleRequestRepository,
} from '@/domain/repositories/WorkflowRepositories';
import { FavoritesUseCases, NotificationUseCases } from '@/application/use-cases/engagementUseCases';
import type { FavoritesRepository, NotificationRepository } from '@/domain/repositories/EngagementRepositories';
import { config } from '../config';
import { MockFavoritesRepository, MockNotificationRepository } from '../mock/MockEngagementRepositories';
import { HttpFavoritesRepository, HttpNotificationRepository } from '../repositories/HttpEngagementRepositories';
import { MockAuthRepository } from '../mock/MockAuthRepository';
import { MockPropertyRepository } from '../mock/MockPropertyRepository';
import {
  MockAdminRepository,
  MockInquiryRepository,
  MockRoleRequestRepository,
} from '../mock/MockWorkflowRepositories';
import { HttpAuthRepository } from '../repositories/HttpAuthRepository';
import { HttpPropertyRepository } from '../repositories/HttpPropertyRepository';
import {
  HttpAdminRepository,
  HttpInquiryRepository,
  HttpRoleRequestRepository,
} from '../repositories/HttpWorkflowRepositories';
import { tokenStorage } from '../storage/tokenStorage';

const mock = config.useMock;

const propertyRepo: PropertyRepository = mock ? new MockPropertyRepository() : new HttpPropertyRepository();
const authRepo: AuthRepository = mock ? new MockAuthRepository() : new HttpAuthRepository();
const inquiryRepo: InquiryRepository = mock ? new MockInquiryRepository() : new HttpInquiryRepository();
const roleRequestRepo: RoleRequestRepository = mock ? new MockRoleRequestRepository() : new HttpRoleRequestRepository();
const adminRepo: AdminRepository = mock ? new MockAdminRepository() : new HttpAdminRepository();
const favoritesRepo: FavoritesRepository = mock ? new MockFavoritesRepository() : new HttpFavoritesRepository();
const notificationRepo: NotificationRepository = mock ? new MockNotificationRepository() : new HttpNotificationRepository();

export const useCases = {
  // Público
  searchProperties: new SearchProperties(propertyRepo),
  getPropertyDetail: new GetPropertyDetail(propertyRepo),
  getWhatsAppLink: new GetWhatsAppLink(propertyRepo),
  compareProperties: new CompareProperties(propertyRepo),
  findNearby: new FindNearbyProperties(propertyRepo),
  findInMapArea: new FindPropertiesInMapArea(propertyRepo),
  // Sesión
  login: new LoginUser(authRepo),
  register: new RegisterUser(authRepo),
  getCurrentUser: new GetCurrentUser(authRepo),
  logout: new LogoutUser(authRepo),
  requestPasswordReset: new RequestPasswordReset(authRepo),
  sendWhatsappCode: new SendWhatsappCode(authRepo),
  verifyWhatsappCode: new VerifyWhatsappCode(authRepo),
  // CLIENTE
  sendInquiry: new SendInquiry(inquiryRepo),
  getMyInquiries: new GetMyInquiries(inquiryRepo),
  requestSellerRole: new RequestSellerRole(roleRequestRepo),
  getMyRoleRequests: new GetMyRoleRequests(roleRequestRepo),
  // VENDEDOR
  getMyProperties: new GetMyProperties(propertyRepo),
  publishProperty: new PublishProperty(propertyRepo),
  editMyProperty: new EditMyProperty(propertyRepo),
  changeAvailability: new ChangeAvailability(propertyRepo),
  getReceivedInquiries: new GetReceivedInquiries(inquiryRepo),
  replyInquiry: new ReplyInquiry(inquiryRepo),
  // Compradores (CLIENTE y VENDEDOR): guardadas y avisos
  favorites: new FavoritesUseCases(favoritesRepo),
  notifications: new NotificationUseCases(notificationRepo),
  // ADMIN
  admin: new AdminUseCases(adminRepo),
};

export const isMockMode = mock;

/** Token opcional (sólo si el backend lo devuelve además de la cookie HttpOnly). */
export const sessionStore = {
  getToken: () => tokenStorage.get(),
  save: (token?: string) => (token ? tokenStorage.set(token) : tokenStorage.clear()),
  clear: () => tokenStorage.clear(),
};
