import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '@app/services/auth.service';

type LoginMethod = 'jwt' | 'oidc' | 'guest';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent {
  method: LoginMethod | null = null;
  email = '';
  password = '';
  loading = false;
  error = '';

  constructor(
    private readonly authService: AuthService,
    private readonly router: Router,
  ) {
    if (this.authService.isAuthenticated) {
      void this.router.navigate(['/dashboard']);
    } else {
      void this.authService.refreshSession().then(() => {
        if (this.authService.isAuthenticated) {
          void this.router.navigate(['/dashboard']);
        }
      });
    }
  }

  async submitJwt(): Promise<void> {
    this.loading = true;
    this.error = '';

    try {
      await this.authService.jwtLogin(this.email, this.password);
      await this.router.navigate(['/login-success']);
    } catch {
      this.error = 'Login failed. Please try again.';
    } finally {
      this.loading = false;
    }
  }

  loginOidc(): void {
    this.loading = true;
    this.authService.oidcLogin();
  }

  async loginGuest(): Promise<void> {
    this.loading = true;
    this.error = '';

    try {
      await this.authService.guestLogin();
      await this.router.navigate(['/dashboard']);
    } catch {
      this.error = 'Guest login failed.';
      this.loading = false;
    }
  }

  goBack(): void {
    this.method = null;
    this.error = '';
  }
}
