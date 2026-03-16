import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { BehaviorSubject, firstValueFrom } from 'rxjs';
import { AuthMethod, TokenResponse, User } from '@app/models/auth.model';
import { environment } from '@environments/environment';

@Injectable({ providedIn: 'root' })
export class AuthService {
	private readonly authBaseUrl = environment.apiUrl;
	private readonly userSubject = new BehaviorSubject<User | null>(null);
	private readonly loadingSubject = new BehaviorSubject<boolean>(true);

	readonly user$ = this.userSubject.asObservable();
	readonly loading$ = this.loadingSubject.asObservable();

	constructor(
		private readonly http: HttpClient,
		private readonly router: Router,
	) {
		void this.refreshSession();
		this.startSessionPolling();
		document.addEventListener('visibilitychange', () => {
			if (document.visibilityState === 'visible') {
				void this.refreshSession();
			}
		});
	}

	get user(): User | null {
		return this.userSubject.value;
	}

	get isAuthenticated(): boolean {
		return !!this.userSubject.value;
	}

	async jwtLogin(email: string, password: string): Promise<void> {
		const data = await firstValueFrom(
			this.http.post<TokenResponse>(`${this.authBaseUrl}${environment.authEndpoints.login}`, {
				email,
				password,
			}),
		);

		localStorage.setItem('accessToken', data.accessToken);
		localStorage.setItem('refreshToken', data.refreshToken);
		localStorage.setItem('authMethod', 'jwt');

		await this.refreshSession();
	}

	oidcLogin(): void {
		const frontendUri = encodeURIComponent(window.location.origin);
		window.location.href = `${this.authBaseUrl}${environment.authEndpoints.oidcLogin}?frontend_uri=${frontendUri}`;
	}

	async guestLogin(): Promise<void> {
		const guestUser: User = {
			sub: `guest-${Date.now()}`,
			email: 'guest@demo.local',
			name: 'Guest User',
		};

		localStorage.setItem('guestUser', JSON.stringify(guestUser));
		localStorage.setItem('authMethod', 'guest');
		this.userSubject.next(guestUser);
	}

	async refreshSession(): Promise<void> {
		const authMethod = localStorage.getItem('authMethod') as AuthMethod | null;

		try {
			if (authMethod === 'guest') {
				const raw = localStorage.getItem('guestUser');
				this.userSubject.next(raw ? (JSON.parse(raw) as User) : null);
				return;
			}

			if (authMethod === 'jwt') {
				const token = localStorage.getItem('accessToken');
				if (!token) {
					this.userSubject.next(null);
					return;
				}

				const headers = new HttpHeaders({ Authorization: `Bearer ${token}` });
				const response = await firstValueFrom(
					this.http.get<{ isAuthenticated?: boolean; user?: User }>(
						`${this.authBaseUrl}${environment.authEndpoints.validateSession}`,
						{ headers },
					),
				);

				if (response?.isAuthenticated === false) {
					this.clearJwtStorage();
					this.userSubject.next(null);
					return;
				}

				this.userSubject.next(response?.user ?? null);
				return;
			}

			const oidcUser = await firstValueFrom(
				this.http.get<User | null>(`${this.authBaseUrl}${environment.authEndpoints.me}`, {
					withCredentials: true,
				}),
			);

			if (oidcUser) {
				if (!authMethod) {
					localStorage.setItem('authMethod', 'oidc');
				}
				this.userSubject.next(oidcUser);
			} else {
				if (authMethod === 'oidc') {
					localStorage.removeItem('authMethod');
				}
				this.userSubject.next(null);
			}
		} catch {
			if (authMethod === 'jwt') {
				this.clearJwtStorage();
			}
			this.userSubject.next(null);
		} finally {
			this.loadingSubject.next(false);
		}
	}

	async logout(): Promise<void> {
		const authMethod = localStorage.getItem('authMethod') as AuthMethod | null;
		this.userSubject.next(null);

		if (authMethod === 'jwt') {
			this.clearJwtStorage();
			await this.router.navigate(['/login']);
			return;
		}

		if (authMethod === 'guest') {
			localStorage.removeItem('guestUser');
			localStorage.removeItem('authMethod');
			await this.router.navigate(['/login']);
			return;
		}

		localStorage.removeItem('authMethod');
		const frontendUri = encodeURIComponent(window.location.origin);
		window.location.href = `${this.authBaseUrl}${environment.authEndpoints.logout}?frontend_uri=${frontendUri}`;
	}

	private clearJwtStorage(): void {
		localStorage.removeItem('accessToken');
		localStorage.removeItem('refreshToken');
		localStorage.removeItem('authMethod');
	}

	private startSessionPolling(): void {
		window.setInterval(async () => {
			const wasAuthenticated = this.isAuthenticated;
			await this.refreshSession();

			if (wasAuthenticated && !this.isAuthenticated && this.router.url.startsWith('/dashboard')) {
				await this.router.navigate(['/login']);
			}
		}, 5000);
	}
}
