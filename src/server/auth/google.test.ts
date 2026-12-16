import { describe, expect, it } from 'vitest';
import {
	getGoogleConfigError,
	getGoogleSocialProvider,
	isGoogleConfigured,
} from './google';

describe('Google credentials', () => {
	it('leaves Google disabled when no credentials are set', () => {
		const creds = { clientId: '', clientSecret: '' };

		expect(isGoogleConfigured(creds)).toBe(false);
		expect(getGoogleConfigError(creds)).toBeUndefined();
		expect(getGoogleSocialProvider(creds)).toBeUndefined();
	});

	it('rejects a client id without a client secret', () => {
		const creds = { clientId: 'client-id', clientSecret: undefined };

		expect(isGoogleConfigured(creds)).toBe(false);
		expect(getGoogleConfigError(creds)).toBe(
			'GOOGLE_CLIENT_ID is set but GOOGLE_CLIENT_SECRET is empty; set both or neither.'
		);
		expect(getGoogleSocialProvider(creds)).toBeUndefined();
	});

	it('rejects a client secret without a client id', () => {
		const creds = { clientId: undefined, clientSecret: 'client-secret' };

		expect(isGoogleConfigured(creds)).toBe(false);
		expect(getGoogleConfigError(creds)).toBe(
			'GOOGLE_CLIENT_SECRET is set but GOOGLE_CLIENT_ID is empty; set both or neither.'
		);
		expect(getGoogleSocialProvider(creds)).toBeUndefined();
	});

	it('registers Google when both credentials are set', () => {
		const creds = { clientId: 'client-id', clientSecret: 'client-secret' };

		expect(isGoogleConfigured(creds)).toBe(true);
		expect(getGoogleConfigError(creds)).toBeUndefined();
		expect(getGoogleSocialProvider(creds)).toEqual({
			google: {
				accessType: 'offline',
				clientId: 'client-id',
				clientSecret: 'client-secret',
				prompt: 'select_account consent',
			},
		});
	});
});
