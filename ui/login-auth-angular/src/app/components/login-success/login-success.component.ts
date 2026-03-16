import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '@app/services/auth.service';

@Component({
  selector: 'app-login-success',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './login-success.component.html',
  styleUrl: './login-success.component.css',
})
export class LoginSuccessComponent implements OnInit, OnDestroy {
  countdown = 3;
  private timerId?: number;

  constructor(
    public readonly authService: AuthService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.timerId = window.setInterval(() => {
      this.countdown -= 1;
      if (this.countdown <= 0) {
        void this.router.navigate(['/dashboard']);
      }
    }, 1000);
  }

  ngOnDestroy(): void {
    if (this.timerId) {
      window.clearInterval(this.timerId);
    }
  }

  continueNow(): void {
    void this.router.navigate(['/dashboard']);
  }
}
