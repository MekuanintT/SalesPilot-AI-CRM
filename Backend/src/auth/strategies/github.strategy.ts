import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, Profile } from 'passport-github2';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class GithubStrategy extends PassportStrategy(Strategy, 'github') {
  constructor(private readonly config: ConfigService) {
    super({
      clientID: config.get<string>('oauth.github.clientId') ?? 'not-configured',
      clientSecret: config.get<string>('oauth.github.clientSecret') ?? 'not-configured',
      callbackURL: config.get<string>('oauth.github.callbackUrl'),
      scope: ['user:email'],
    });
  }

  validate(_accessToken: string, _refreshToken: string, profile: Profile) {
    const email = profile.emails?.[0]?.value;
    const [firstName, ...rest] = (profile.displayName || profile.username || '').split(' ');
    return {
      githubId: profile.id,
      email,
      firstName: firstName || profile.username,
      lastName: rest.join(' ') || undefined,
      avatarUrl: profile.photos?.[0]?.value,
    };
  }
}
