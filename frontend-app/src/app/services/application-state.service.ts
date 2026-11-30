import { inject, Injectable } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder } from '@angular/forms';
import { TranslateService } from '@ngx-translate/core';
import { debounceTime, startWith } from 'rxjs';

export type DashboardPreset = 'day' | 'week' | 'month';

@Injectable({
  providedIn: 'root',
})
export class ApplicationStateService {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly translateService = inject(TranslateService);

  public readonly formElement = this.formBuilder.group({
    language: this.formBuilder.control<string>('de'),
    darkMode: this.formBuilder.control<boolean>(window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false),
    showHelp: this.formBuilder.control<boolean>(true),
    previousTenantId: this.formBuilder.control<string | null>(null),
    // The dashboard opens in the view that was used last.
    dashboardPreset: this.formBuilder.control<DashboardPreset>('week'),
  });

  // The exact range the dashboard showed last, so leaving the page and coming back changes nothing. Kept in
  // memory and only for the day it was set on: the next morning the dashboard starts on today again.
  public dashboardRange?: { params: Record<string, string>; storedOn: string };

  public readonly showHelp = toSignal(this.formElement.controls.showHelp.valueChanges.pipe(startWith(this.formElement.controls.showHelp.value)));
  public readonly darkMode = toSignal(this.formElement.controls.darkMode.valueChanges.pipe(startWith(this.formElement.controls.darkMode.value)));

  public constructor() {
    this.loadState();

    this.formElement.controls.darkMode.valueChanges //
      .pipe(startWith(this.formElement.controls.darkMode.value))
      .subscribe((isDarkMode) => {
        document.querySelector('html')?.classList.toggle('dark', isDarkMode);
        // The browser's bar, and the status bar of the installed app, take the colour of the header (surface 0 / 900).
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDarkMode ? '#18181b' : '#ffffff');
      });

    this.formElement.controls.language.valueChanges //
      .pipe(startWith(this.formElement.controls.language.value))
      .subscribe((language) => this.translateService.use(language));

    this.formElement.valueChanges.pipe(debounceTime(100)).subscribe(() => this.storeState());
  }

  private storeState(): void {
    const state = this.formElement.getRawValue();
    localStorage.setItem('APPLICATION_STATE', JSON.stringify(state));
  }

  private loadState(): void {
    const stateJson = localStorage.getItem('APPLICATION_STATE');
    if (stateJson) {
      try {
        this.formElement.patchValue(JSON.parse(stateJson));
      } catch {
        localStorage.removeItem('APPLICATION_STATE');
      }
    }
  }

  public toggleTheme(): void {
    this.formElement.patchValue({ darkMode: !this.formElement.controls.darkMode.value });
  }

  public toggleHelp(): void {
    this.formElement.patchValue({ showHelp: !this.formElement.controls.showHelp.value });
  }

  public toggleLanguage(): void {
    this.formElement.patchValue({ language: this.formElement.controls.language.value === 'en' ? 'de' : 'en' });
  }
}
