import { PlayerBaseEntity, PlayerGroupEntity, UserBaseEntity } from '@/shared/api/contracts';
import { ResponseBaseEntity } from '@/shared/api/schemas';

// Регистрация
export type TPostSignUpRequest = {
  login: string;
  password: string;
  email: string;
};
export type TPostSignUpResponse = ResponseBaseEntity & {
  data: UserBaseEntity & {
    accessToken: string;
  };
};

// Авторизация
export type ApiPostSignInRequest = {
  login: string;
  password: string;
};
export type ApiPostSignInResponse = ResponseBaseEntity & {
  data: {
    accessToken: string;
    expiresIn: number;
  };
};

// Игроки
export type TGetPlayersRequest = {
  take: number;
  offset: number;
  findName?: string;
  findUuid?: string;
  findIp?: string;
  findHwid?: string;
  onlyBlocked?: boolean;
  onlyDeviceBlocked?: boolean;
  sortBy?: TPlayersSortBy;
  sortDesc?: boolean;
  findLocalIp?: string;
  authFrom?: string;
  authTo?: string;
  onlyMultiAccounts?: boolean;
  onlyLauncherStarted?: boolean;
  withoutHwid?: boolean;
};

// 0 имя, 1 авторизации, 2 окончание сессии, 3 последний вход, 4 учётки на железе
export type TPlayersSortBy = 0 | 1 | 2 | 3 | 4;

export type TPlayerGroupsBy = 'hwid' | 'ip' | 'localIp';
export type TGetPlayerGroupsRequest = {
  by: TPlayerGroupsBy;
  take: number;
  offset: number;
  minAccounts?: number;
  find?: string;
};
export type TGetPlayerGroupsResponse = ResponseBaseEntity & {
  data: PlayerGroupEntity[];
};
export type TGetPlayersResponse = ResponseBaseEntity & {
  data: PlayerBaseEntity[];
};

// Бан юзера
export type TPostBanPlayersRequest = string[];
export type TPostBanPlayersOptions = { deviceBlock?: boolean };
export type TPostBanPlayersResponse = ResponseBaseEntity & {};

// Разбан юзера
export type TPostPardonPlayersOptions = { deviceUnblock?: boolean };

// Удаление юзера
export type TPostRemovePlayersRequest = string[];
export type TPostRemovePlayersResponse = ResponseBaseEntity & {};
