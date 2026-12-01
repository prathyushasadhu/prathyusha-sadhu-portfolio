import { Component, PLATFORM_ID, inject } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { serviceOfferings, ServiceOffering } from '../../core/portfolio.data';
import { ActiveSectionService } from '../../core/active-section.service';

@Component({
  selector: 'app-services',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './services.component.html',
  styleUrls: ['./services.component.scss'],
})
export class ServicesComponent {
  private platformId = inject(PLATFORM_ID);
  private activeSectionService = inject(ActiveSectionService);

  readonly services: ServiceOffering[] = serviceOfferings;

  onCardMouseMove(event: MouseEvent): void {
    if (!isPlatformBrowser(this.platformId)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const target = event.currentTarget as HTMLElement | null;
    if (!target) return;

    const rect = target.getBoundingClientRect();
    target.style.setProperty('--glare-x', `${event.clientX - rect.left}px`);
    target.style.setProperty('--glare-y', `${event.clientY - rect.top}px`);
  }

  onCardMouseLeave(event: MouseEvent): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const target = event.currentTarget as HTMLElement | null;
    if (!target) return;

    target.style.removeProperty('--glare-x');
    target.style.removeProperty('--glare-y');
  }

  onCtaNavigate(sectionId: string): void {
    this.activeSectionService.setActive(sectionId);
  }
}
