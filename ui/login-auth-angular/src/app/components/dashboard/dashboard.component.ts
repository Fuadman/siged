import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { AuthService } from '@app/services/auth.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent {
  constructor(public readonly authService: AuthService) {}

  async logout(): Promise<void> {
    await this.authService.logout();
  }
}
