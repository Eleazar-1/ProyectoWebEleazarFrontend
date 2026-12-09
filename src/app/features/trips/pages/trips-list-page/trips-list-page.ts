import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { catchError, debounceTime, distinctUntilChanged, of, switchMap, tap } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { CitiesApiService, Ciudad } from '../../../../core/cities/cities-api.service';
import { TripsApiService } from '../../data-access/trips-api.service';
import { InvitacionesApiService } from '../../data-access/invitaciones-api.service';
import { Viaje } from '../../models/trip.model';
import { Invitacion } from '../../models/invitation.model';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';

@Component({
  selector: 'app-trips-list-page',
  imports: [ReactiveFormsModule, DatePipe, RouterLink, TranslatePipe],
  templateUrl: './trips-list-page.html',
  styleUrl: './trips-list-page.scss',
})
export class TripsListPage {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly tripsApi = inject(TripsApiService);
  private readonly invitacionesApi = inject(InvitacionesApiService);
  private readonly citiesApi = inject(CitiesApiService);
  private readonly auth = inject(AuthService);

  protected readonly misViajes = signal<Viaje[]>([]);
  protected readonly participo = signal<Viaje[]>([]);
  protected readonly invitaciones = signal<Invitacion[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal('');

  protected readonly showForm = signal(false);
  protected readonly saving = signal(false);
  protected readonly formError = signal('');

  // Autocompletado de ciudades para el destino
  protected readonly ciudades = signal<Ciudad[]>([]);
  protected readonly buscandoCiudad = signal(false);
  // Última ciudad elegida de la lista; el destino solo es válido si coincide con ella.
  protected readonly ciudadSeleccionada = signal('');

  protected readonly form = this.fb.group({
    nombre: this.fb.control('', [Validators.required]),
    destino: this.fb.control('', [Validators.required]),
    fechaInicio: this.fb.control('', [Validators.required]),
    fechaFin: this.fb.control('', [Validators.required]),
    presupuesto: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]),
  });

  constructor() {
    this.cargar();

    // Al escribir en "destino": invalidamos la selección y buscamos sugerencias.
    this.form.controls.destino.valueChanges
      .pipe(
        tap(() => this.ciudadSeleccionada.set('')),
        debounceTime(300),
        distinctUntilChanged(),
        switchMap((texto) => {
          const query = (texto ?? '').trim();
          if (query.length < 2) {
            this.ciudades.set([]);
            return of<Ciudad[]>([]);
          }
          this.buscandoCiudad.set(true);
          return this.citiesApi.buscar(query).pipe(catchError(() => of<Ciudad[]>([])));
        }),
        takeUntilDestroyed(),
      )
      .subscribe((lista) => {
        this.buscandoCiudad.set(false);
        this.ciudades.set(lista);
      });
  }

  protected seleccionarCiudad(ciudad: Ciudad): void {
    // emitEvent:false para no relanzar la búsqueda al fijar el valor elegido.
    this.form.controls.destino.setValue(ciudad.value, { emitEvent: false });
    this.ciudadSeleccionada.set(ciudad.value);
    this.ciudades.set([]);
  }

  private get email(): string {
    return this.auth.user()?.email ?? '';
  }

  protected cargar(): void {
    const email = this.email;
    if (!email) {
      return;
    }
    this.loading.set(true);
    this.error.set('');

    this.tripsApi.getByCreador(email).subscribe({
      next: (viajes) => {
        this.misViajes.set(viajes);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set('No hemos podido cargar tus viajes. Inténtalo de nuevo más tarde.');
      },
    });

    this.tripsApi.getByUsuario(email).subscribe({
      next: (viajes) => this.participo.set(viajes),
      error: () => this.participo.set([]),
    });

    this.cargarInvitaciones();
  }

  protected cargarInvitaciones(): void {
    const email = this.email;
    if (!email) {
      return;
    }
    this.invitacionesApi.getInvitaciones(email).subscribe({
      next: (lista) => this.invitaciones.set(lista),
      error: () => this.invitaciones.set([]),
    });
  }

  protected aceptarInvitacion(id: number): void {
    this.invitacionesApi.aceptar(this.email, id).subscribe({
      next: () => {
        this.cargarInvitaciones();
        // Al aceptar, ese viaje pasa a "en los que participo".
        this.tripsApi.getByUsuario(this.email).subscribe((viajes) => this.participo.set(viajes));
      },
      error: () => this.cargarInvitaciones(),
    });
  }

  protected denegarInvitacion(id: number): void {
    this.invitacionesApi.rechazar(this.email, id).subscribe({
      next: () => this.cargarInvitaciones(),
      error: () => this.cargarInvitaciones(),
    });
  }

  protected abrirForm(): void {
    this.formError.set('');
    this.ciudades.set([]);
    this.ciudadSeleccionada.set('');
    this.form.reset({ nombre: '', destino: '', fechaInicio: '', fechaFin: '', presupuesto: null });
    this.showForm.set(true);
  }

  protected cerrarForm(): void {
    this.showForm.set(false);
  }

  protected crear(): void {
    this.formError.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set('Rellena todos los campos. El presupuesto debe ser mayor que 0.');
      return;
    }

    // El destino debe ser una ciudad elegida de las sugerencias.
    if (!this.ciudadSeleccionada() || this.form.controls.destino.value !== this.ciudadSeleccionada()) {
      this.formError.set('Elige un destino de la lista de sugerencias de ciudades.');
      return;
    }

    const v = this.form.getRawValue();
    if (v.fechaFin < v.fechaInicio) {
      this.formError.set('La fecha de fin no puede ser anterior a la de inicio.');
      return;
    }

    const viaje: Viaje = {
      nombre: v.nombre.trim(),
      destino: v.destino.trim(),
      fechaInicio: `${v.fechaInicio}T00:00:00`,
      fechaFin: `${v.fechaFin}T00:00:00`,
      presupuesto: v.presupuesto as number,
      creador: { email: this.email },
    };

    this.saving.set(true);
    this.tripsApi.crear(viaje).subscribe({
      next: () => {
        this.saving.set(false);
        this.showForm.set(false);
        this.cargar();
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        this.formError.set(mensajeDeError(err));
      },
    });
  }
}

/** Traduce el error HTTP del backend a un mensaje para el usuario. */
function mensajeDeError(err: HttpErrorResponse): string {
  const detalle = err.error?.detail as string | undefined;
  switch (err.status) {
    case 0:
      return 'Servicio no disponible en este momento. Inténtalo de nuevo más tarde.';
    case 400:
      return detalle ?? 'Revisa los datos del viaje e inténtalo de nuevo.';
    case 404:
      return 'No se ha encontrado tu usuario. Vuelve a iniciar sesión.';
    default:
      return 'No hemos podido crear el viaje. Inténtalo de nuevo más tarde.';
  }
}
