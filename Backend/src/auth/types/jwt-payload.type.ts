export interface JwtAccessPayload {
  sub: string; // userId
  email: string;
}

export interface JwtRefreshPayload {
  sub: string;
  tokenId: string; // id of the RefreshToken row, so it can be looked up/revoked
}

export interface Jwt2faPayload {
  sub: string;
  purpose: '2fa';
}

export interface JwtVerificationPayload {
  sub: string;
  purpose: 'email-verify';
}

export interface JwtResetPayload {
  sub: string;
  purpose: 'password-reset';
}
