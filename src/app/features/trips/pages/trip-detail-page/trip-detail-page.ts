import { Component, computed, inject, OnDestroy, PLATFORM_ID, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe, DecimalPipe, isPlatformBrowser, UpperCasePipe } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { catchError, debounceTime, distinctUntilChanged, of, switchMap, tap } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { CitiesApiService, Ciudad } from '../../../../core/cities/cities-api.service';
import { TripNavService } from '../../../../core/trip-nav/trip-nav.service';
import { TripsApiService } from '../../data-access/trips-api.service';
import { InvitacionesApiService } from '../../data-access/invitaciones-api.service';
import { GastosApiService } from '../../data-access/gastos-api.service';
import { ActividadesApiService } from '../../data-access/actividades-api.service';
import { VotacionesApiService } from '../../data-access/votaciones-api.service';
import { PermisosApiService } from '../../data-access/permisos-api.service';
import { Viaje } from '../../models/trip.model';
import { Participante } from '../../models/participant.model';
import { Gasto } from '../../models/expense.model';
import { Actividad } from '../../models/activity.model';
import { Votacion } from '../../models/vote.model';
import { Permiso, Rol } from '../../models/permission.model';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';

@Component({
  selector: 'app-trip-detail-page',
  imports: [ReactiveFormsModule, DatePipe, DecimalPipe, UpperCasePipe, TranslatePipe],
  templateUrl: './trip-detail-page.html',
  styleUrl: './trip-detail-page.scss',
})
export class TripDetailPage implements OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly tripsApi = inject(TripsApiService);
  private readonly invitacionesApi = inject(InvitacionesApiService);
  private readonly gastosApi = inject(GastosApiService);
  private readonly actividadesApi = inject(ActividadesApiService);
  private readonly votacionesApi = inject(VotacionesApiService);
  private readonly permisosApi = inject(PermisosApiService);
  private readonly citiesApi = inject(CitiesApiService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly platformId = inject(PLATFORM_ID);
  // La navegación de secciones vive en la barra lateral (app-shell) vía este servicio.
  protected readonly tripNav = inject(TripNavService);

  protected readonly nombre = this.route.snapshot.paramMap.get('nombre') ?? '';
  // Email del usuario de la sesión (el que está viendo).
  protected readonly sessionEmail = this.auth.user()?.email ?? '';
  // El viaje se identifica por nombre + email del creador. Si entramos como participante,
  // el creador llega en ?org; si no, el creador somos nosotros.
  private readonly creadorEmail = this.route.snapshot.queryParamMap.get('org') || this.sessionEmail;
  protected readonly esOrganizador = this.sessionEmail !== '' && this.sessionEmail === this.creadorEmail;

  // Rol y permisos del usuario actual en el viaje.
  protected readonly rol = signal<Rol>(this.esOrganizador ? 'ORGANIZADOR' : 'VOTANTE');
  protected readonly puedeEditar = computed(() => this.esOrganizador || this.rol() === 'EDITOR');
  protected readonly puedeVotar = computed(() => this.rol() !== 'NINGUNO');
  // Lista de participantes con su rol (solo la carga el organizador).
  protected readonly permisos = signal<Permiso[]>([]);

  // Modal de gestión de permisos de un participante
  protected readonly showPermisoForm = signal(false);
  protected readonly permisoTarget = signal<{ email: string; nombre: string } | null>(null);
  protected readonly permisoRol = this.fb.control<Rol>('VOTANTE');
  protected readonly savingPermiso = signal(false);

  protected readonly trip = signal<Viaje | null>(null);
  protected readonly participants = signal<Participante[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal('');

  // Metadatos de la sección activa (para el encabezado de secciones en construcción).
  protected readonly activeMeta = computed(
    () => this.tripNav.sections.find((s) => s.id === this.tripNav.active()) ?? this.tripNav.sections[0],
  );

  // Resumen: métricas calculadas
  protected readonly dias = computed(() => {
    const v = this.trip();
    if (!v?.fechaInicio || !v?.fechaFin) {
      return 0;
    }
    const ms = new Date(v.fechaFin).getTime() - new Date(v.fechaInicio).getTime();
    return Math.max(1, Math.round(ms / 86_400_000) + 1);
  });
  // Reloj: hora actual, se actualiza cada segundo (solo en navegador).
  protected readonly ahora = signal(new Date());
  private relojId: ReturnType<typeof setInterval> | null = null;

  /** Próxima actividad: la más cercana cuya fecha/hora aún no ha pasado. */
  protected readonly proximaActividad = computed(() => {
    const ahoraMs = this.ahora().getTime();
    const futuras = this.actividades()
      .map((a) => ({ a, ms: fechaHoraMs(a.fecha, a.hora) }))
      .filter((x) => x.ms !== null && x.ms >= ahoraMs)
      .sort((x, y) => (x.ms as number) - (y.ms as number));
    return futuras.length > 0 ? futuras[0].a : null;
  });

  /** Texto relativo de cuándo es la próxima actividad. */
  protected readonly proximaCuando = computed(() => {
    const a = this.proximaActividad();
    if (!a) {
      return '';
    }
    const ms = fechaHoraMs(a.fecha, a.hora);
    if (ms === null) {
      return '';
    }
    const dias = Math.floor((startOfDay(ms) - startOfDay(this.ahora().getTime())) / 86_400_000);
    const hora = a.hora ? ` a las ${a.hora}` : '';
    if (dias <= 0) {
      return `Hoy${hora}`;
    }
    if (dias === 1) {
      return `Mañana${hora}`;
    }
    return `En ${dias} días${hora}`;
  });

  protected readonly totalPersonas = computed(() => this.participants().length + 1);
  protected readonly gastoPorPersona = computed(() => {
    const v = this.trip();
    return v ? (v.presupuesto ?? 0) / this.totalPersonas() : 0;
  });

  // Personas del viaje (organizador + participantes), para el selector "pagado por".
  protected readonly personas = computed(() => {
    const lista: { email: string; nombre: string }[] = [];
    const creador = this.trip()?.creador;
    if (creador) {
      lista.push({ email: creador.email, nombre: creador.nombre || creador.email });
    }
    for (const p of this.participants()) {
      lista.push({ email: p.email, nombre: p.nombre || p.email });
    }
    return lista;
  });

  // Gastos
  protected readonly gastos = signal<Gasto[]>([]);
  protected readonly gastosError = signal('');
  protected readonly totalGastos = computed(() =>
    this.gastos().reduce((suma, g) => suma + (g.cantidad || 0), 0),
  );
  /** Coste sumado de todas las actividades del itinerario. */
  protected readonly costeActividades = computed(() =>
    this.actividades().reduce((suma, a) => suma + (a.coste || 0), 0),
  );
  /** Total gastado = gastos manuales + coste de las actividades. */
  protected readonly totalGastado = computed(() => this.totalGastos() + this.costeActividades());
  protected readonly restante = computed(() => {
    const v = this.trip();
    return v ? (v.presupuesto ?? 0) - this.totalGastado() : 0;
  });
  /** Actividades con coste > 0, para reflejarlas también en Gastos. */
  protected readonly gastosDeActividades = computed(() =>
    this.actividades().filter((a) => (a.coste || 0) > 0),
  );

  // Editar presupuesto desde Gastos
  protected readonly showBudgetForm = signal(false);
  protected readonly budgetControl = this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]);
  protected readonly savingBudget = signal(false);
  protected readonly budgetError = signal('');

  protected readonly gastoForm = this.fb.group({
    concepto: this.fb.control('', [Validators.required]),
    cantidad: this.fb.control<number | null>(null, [Validators.required, Validators.min(0.01)]),
    categoria: this.fb.control('Otros', [Validators.required]),
    fecha: this.fb.control('', [Validators.required]),
  });
  protected readonly showGastoForm = signal(false);
  protected readonly savingGasto = signal(false);
  protected readonly gastoFormError = signal('');
  // Emails de los viajeros que comparten el gasto que se está creando.
  protected readonly gastoParticipantes = signal<string[]>([]);

  /** Reparto del total entre viajeros: a cada uno su parte de cada gasto/actividad en que participa. */
  protected readonly repartoPorPersona = computed(() => {
    const personas = this.personas();
    const emails = personas.map((p) => p.email);
    const consumido = new Map<string, number>(emails.map((e) => [e, 0]));

    const repartir = (cantidad: number, participantes: string[] | undefined) => {
      // Sin participantes => se reparte entre todos los viajeros.
      const lista = participantes && participantes.length > 0 ? participantes : emails;
      const validos = lista.filter((e) => consumido.has(e));
      if (validos.length === 0 || cantidad <= 0) {
        return;
      }
      const parte = cantidad / validos.length;
      for (const e of validos) {
        consumido.set(e, (consumido.get(e) ?? 0) + parte);
      }
    };

    for (const g of this.gastos()) {
      repartir(g.cantidad || 0, g.participantes);
    }
    for (const a of this.actividades()) {
      repartir(a.coste || 0, a.participantes);
    }

    return personas.map((p) => ({ nombre: p.nombre, email: p.email, total: consumido.get(p.email) ?? 0 }));
  });

  // Itinerario (actividades)
  protected readonly actividades = signal<Actividad[]>([]);
  protected readonly actividadesError = signal('');
  // Agrupadas por día (el backend ya las devuelve ordenadas por fecha y hora).
  protected readonly itinerarioPorDia = computed(() => {
    const grupos = new Map<string, Actividad[]>();
    for (const a of this.actividades()) {
      const lista = grupos.get(a.fecha) ?? [];
      lista.push(a);
      grupos.set(a.fecha, lista);
    }
    return Array.from(grupos, ([fecha, items]) => ({ fecha, items }));
  });

  protected readonly actividadForm = this.fb.group({
    titulo: this.fb.control('', [Validators.required]),
    fecha: this.fb.control('', [Validators.required]),
    hora: this.fb.control(''),
    ubicacion: this.fb.control(''),
    categoria: this.fb.control('Visita', [Validators.required]),
    coste: this.fb.control<number | null>(null, [Validators.min(0)]),
    descripcion: this.fb.control(''),
  });
  protected readonly showActividadForm = signal(false);
  protected readonly savingActividad = signal(false);
  protected readonly actividadFormError = signal('');
  // null = creando; un id = editando esa actividad.
  protected readonly editandoActividadId = signal<number | null>(null);
  // Emails de los viajeros que participan en la actividad que se está creando/editando.
  protected readonly actividadParticipantes = signal<string[]>([]);

  // Votaciones
  protected readonly votaciones = signal<Votacion[]>([]);
  protected readonly votacionesError = signal('');
  protected readonly votacionForm = this.fb.group({
    titulo: this.fb.control('', [Validators.required]),
    fecha: this.fb.control('', [Validators.required]),
    hora: this.fb.control(''),
    ubicacion: this.fb.control(''),
    categoria: this.fb.control('Ocio', [Validators.required]),
    coste: this.fb.control<number | null>(null, [Validators.min(0)]),
    descripcion: this.fb.control(''),
  });
  protected readonly showVotacionForm = signal(false);
  protected readonly savingVotacion = signal(false);
  protected readonly votacionFormError = signal('');

  // Invitar participante
  protected readonly addForm = this.fb.group({
    email: this.fb.control('', [Validators.required, Validators.email]),
  });
  protected readonly adding = signal(false);
  protected readonly partError = signal('');
  protected readonly partInfo = signal('');

  // Editar / eliminar viaje
  protected readonly editForm = this.fb.group({
    nombre: this.fb.control('', [Validators.required]),
    destino: this.fb.control('', [Validators.required]),
    fechaInicio: this.fb.control('', [Validators.required]),
    fechaFin: this.fb.control('', [Validators.required]),
    presupuesto: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]),
  });
  protected readonly showEdit = signal(false);
  protected readonly savingEdit = signal(false);
  protected readonly editError = signal('');
  protected readonly showDeleteConfirm = signal(false);
  protected readonly deleting = signal(false);

  // Autocompletado de ciudades para el destino (al editar)
  protected readonly ciudadesEdit = signal<Ciudad[]>([]);
  protected readonly buscandoCiudadEdit = signal(false);
  protected readonly ciudadSeleccionadaEdit = signal('');

  constructor() {
    // Muestra la navegación de secciones en la barra lateral mientras estemos en el viaje.
    this.tripNav.open(this.nombre);
    this.cargar();

    // Reloj en tiempo real (solo en el navegador).
    if (isPlatformBrowser(this.platformId)) {
      this.relojId = setInterval(() => this.ahora.set(new Date()), 1000);
    }

    // Autocompletado de ciudades en el campo "destino" del formulario de edición.
    this.editForm.controls.destino.valueChanges
      .pipe(
        tap(() => this.ciudadSeleccionadaEdit.set('')),
        debounceTime(300),
        distinctUntilChanged(),
        switchMap((texto) => {
          const query = (texto ?? '').trim();
          if (query.length < 2) {
            this.ciudadesEdit.set([]);
            return of<Ciudad[]>([]);
          }
          this.buscandoCiudadEdit.set(true);
          return this.citiesApi.buscar(query).pipe(catchError(() => of<Ciudad[]>([])));
        }),
        takeUntilDestroyed(),
      )
      .subscribe((lista) => {
        this.buscandoCiudadEdit.set(false);
        this.ciudadesEdit.set(lista);
      });
  }

  protected seleccionarCiudadEdit(ciudad: Ciudad): void {
    this.editForm.controls.destino.setValue(ciudad.value, { emitEvent: false });
    this.ciudadSeleccionadaEdit.set(ciudad.value);
    this.ciudadesEdit.set([]);
  }

  ngOnDestroy(): void {
    // Al salir del viaje, oculta la navegación de secciones de la barra lateral.
    this.tripNav.close();
    if (this.relojId !== null) {
      clearInterval(this.relojId);
    }
  }

  protected cargar(): void {
    if (!this.nombre || !this.creadorEmail) {
      return;
    }
    this.loading.set(true);
    this.error.set('');

    this.tripsApi.buscar(this.nombre, this.creadorEmail).subscribe({
      next: (viaje) => {
        this.trip.set(viaje);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set('No hemos podido cargar este viaje.');
      },
    });

    this.cargarParticipantes();
    this.cargarGastos();
    this.cargarActividades();
    this.cargarVotaciones();

    // Rol del usuario actual en este viaje (para habilitar/ocultar acciones).
    this.permisosApi.miRol(this.nombre, this.creadorEmail, this.sessionEmail).subscribe({
      next: (r) => this.rol.set(r.rol),
      error: () => {},
    });
    if (this.esOrganizador) {
      this.cargarPermisos();
    }
  }

  protected cargarPermisos(): void {
    if (!this.esOrganizador) {
      return;
    }
    this.permisosApi.listar(this.nombre, this.creadorEmail).subscribe({
      next: (lista) => this.permisos.set(lista),
      error: () => this.permisos.set([]),
    });
  }

  /** Rol de un participante (para mostrarlo al organizador). */
  protected rolDe(email: string): Rol {
    return this.permisos().find((p) => p.email === email)?.rol ?? 'VOTANTE';
  }

  protected cargarParticipantes(): void {
    if (!this.nombre || !this.creadorEmail) {
      return;
    }
    this.tripsApi.getParticipantes(this.nombre, this.creadorEmail).subscribe({
      next: (lista) => this.participants.set(lista),
      error: () => this.participants.set([]),
    });
  }

  // --- Invitar participantes ---

  protected addParticipante(): void {
    this.partError.set('');
    this.partInfo.set('');

    if (this.addForm.invalid) {
      this.addForm.markAllAsTouched();
      this.partError.set('Introduce un correo electrónico válido.');
      return;
    }

    const email = this.addForm.getRawValue().email.trim();
    this.adding.set(true);

    this.invitacionesApi.invitar(this.nombre, this.creadorEmail, [email]).subscribe({
      next: () => {
        this.adding.set(false);
        this.addForm.reset({ email: '' });
        this.partInfo.set('Invitación enviada. Aparecerá como participante cuando la acepte.');
      },
      error: (err: HttpErrorResponse) => {
        this.adding.set(false);
        this.partError.set(mensajeParticipante(err));
      },
    });
  }

  protected removeParticipante(email: string): void {
    this.partError.set('');
    this.partInfo.set('');

    this.tripsApi.removeParticipante(this.nombre, this.creadorEmail, email).subscribe({
      next: () => {
        this.cargarParticipantes();
        this.cargarPermisos();
      },
      error: (err: HttpErrorResponse) => this.partError.set(mensajeParticipante(err)),
    });
  }

  // --- Permisos de un participante (solo organizador) ---

  protected abrirPermiso(p: Participante): void {
    this.permisoTarget.set({ email: p.email, nombre: p.nombre || p.email });
    this.permisoRol.setValue(this.rolDe(p.email) === 'EDITOR' ? 'EDITOR' : 'VOTANTE');
    this.showPermisoForm.set(true);
  }

  protected cerrarPermiso(): void {
    this.showPermisoForm.set(false);
  }

  protected guardarPermiso(): void {
    const target = this.permisoTarget();
    if (!target) {
      return;
    }
    this.savingPermiso.set(true);
    this.permisosApi.setRol(this.nombre, this.creadorEmail, target.email, this.permisoRol.value).subscribe({
      next: () => {
        this.savingPermiso.set(false);
        this.showPermisoForm.set(false);
        this.cargarPermisos();
      },
      error: () => this.savingPermiso.set(false),
    });
  }

  // --- Gastos ---

  protected cargarGastos(): void {
    if (!this.nombre || !this.creadorEmail) {
      return;
    }
    this.gastosError.set('');
    this.gastosApi.listar(this.nombre, this.creadorEmail).subscribe({
      next: (lista) => this.gastos.set(lista),
      error: () => this.gastosError.set('No hemos podido cargar los gastos.'),
    });
  }

  protected abrirGastoForm(): void {
    this.gastoFormError.set('');
    const hoy = new Date().toISOString().slice(0, 10);
    this.gastoForm.reset({ concepto: '', cantidad: null, categoria: 'Otros', fecha: hoy });
    // Por defecto participan todos los viajeros.
    this.gastoParticipantes.set(this.personas().map((p) => p.email));
    this.showGastoForm.set(true);
  }

  protected toggleGastoParticipante(email: string): void {
    this.gastoParticipantes.update((lista) =>
      lista.includes(email) ? lista.filter((e) => e !== email) : [...lista, email],
    );
  }

  protected cerrarGastoForm(): void {
    this.showGastoForm.set(false);
  }

  protected crearGasto(): void {
    this.gastoFormError.set('');

    if (this.gastoForm.invalid) {
      this.gastoForm.markAllAsTouched();
      this.gastoFormError.set('Rellena concepto, cantidad (mayor que 0), categoría y fecha.');
      return;
    }

    if (this.gastoParticipantes().length === 0) {
      this.gastoFormError.set('Selecciona al menos un viajero que participe en el gasto.');
      return;
    }

    const f = this.gastoForm.getRawValue();
    const gasto: Gasto = {
      concepto: f.concepto.trim(),
      cantidad: f.cantidad as number,
      fecha: f.fecha,
      categoria: f.categoria,
      // Se registra automáticamente quién crea el gasto (usuario de la sesión).
      pagadoPor: this.auth.user()?.name || this.sessionEmail,
      participantes: this.gastoParticipantes(),
    };

    this.savingGasto.set(true);
    this.gastosApi.crear(this.nombre, this.creadorEmail, gasto).subscribe({
      next: () => {
        this.savingGasto.set(false);
        this.showGastoForm.set(false);
        this.cargarGastos();
      },
      error: (err: HttpErrorResponse) => {
        this.savingGasto.set(false);
        this.gastoFormError.set(mensajeViaje(err));
      },
    });
  }

  protected eliminarGasto(id: number | undefined): void {
    if (id == null) {
      return;
    }
    this.gastosApi.eliminar(this.nombre, this.creadorEmail, id).subscribe({
      next: () => this.cargarGastos(),
      error: () => this.gastosError.set('No hemos podido eliminar el gasto.'),
    });
  }

  // --- Editar presupuesto (desde Gastos) ---

  protected abrirBudgetForm(): void {
    this.budgetError.set('');
    this.budgetControl.setValue(this.trip()?.presupuesto ?? null);
    this.showBudgetForm.set(true);
  }

  protected cerrarBudgetForm(): void {
    this.showBudgetForm.set(false);
  }

  protected guardarBudget(): void {
    this.budgetError.set('');

    if (this.budgetControl.invalid) {
      this.budgetControl.markAsTouched();
      this.budgetError.set('Introduce un presupuesto mayor que 0.');
      return;
    }

    const t = this.trip();
    if (!t) {
      return;
    }
    const nuevo = this.budgetControl.value as number;
    const viaje: Viaje = {
      nombre: t.nombre,
      destino: t.destino,
      fechaInicio: t.fechaInicio,
      fechaFin: t.fechaFin,
      presupuesto: nuevo,
      creador: { email: this.creadorEmail },
    };

    this.savingBudget.set(true);
    this.tripsApi.actualizar(this.nombre, viaje).subscribe({
      next: () => {
        this.savingBudget.set(false);
        this.showBudgetForm.set(false);
        this.trip.update((v) => (v ? { ...v, presupuesto: nuevo } : v));
      },
      error: (err: HttpErrorResponse) => {
        this.savingBudget.set(false);
        this.budgetError.set(mensajeViaje(err));
      },
    });
  }

  // --- Itinerario (actividades) ---

  protected cargarActividades(): void {
    if (!this.nombre || !this.creadorEmail) {
      return;
    }
    this.actividadesError.set('');
    this.actividadesApi.listar(this.nombre, this.creadorEmail).subscribe({
      next: (lista) => this.actividades.set(lista),
      error: () => this.actividadesError.set('No hemos podido cargar el itinerario.'),
    });
  }

  protected abrirActividadForm(): void {
    this.actividadFormError.set('');
    this.editandoActividadId.set(null);
    // Por defecto, el día de inicio del viaje.
    const fechaDefecto = (this.trip()?.fechaInicio ?? '').slice(0, 10);
    this.actividadForm.reset({
      titulo: '',
      fecha: fechaDefecto,
      hora: '',
      ubicacion: '',
      categoria: 'Visita',
      coste: null,
      descripcion: '',
    });
    this.actividadParticipantes.set(this.personas().map((p) => p.email));
    this.showActividadForm.set(true);
  }

  protected abrirEditarActividad(a: Actividad): void {
    this.actividadFormError.set('');
    this.editandoActividadId.set(a.id ?? null);
    this.actividadForm.reset({
      titulo: a.titulo,
      fecha: (a.fecha ?? '').slice(0, 10),
      hora: a.hora ?? '',
      ubicacion: a.ubicacion ?? '',
      categoria: a.categoria || 'Visita',
      coste: a.coste ?? null,
      descripcion: a.descripcion ?? '',
    });
    // Participantes de la actividad (o todos si no tenía).
    this.actividadParticipantes.set(
      a.participantes && a.participantes.length > 0 ? [...a.participantes] : this.personas().map((p) => p.email),
    );
    this.showActividadForm.set(true);
  }

  protected toggleActividadParticipante(email: string): void {
    this.actividadParticipantes.update((lista) =>
      lista.includes(email) ? lista.filter((e) => e !== email) : [...lista, email],
    );
  }

  protected cerrarActividadForm(): void {
    this.showActividadForm.set(false);
  }

  protected guardarActividad(): void {
    this.actividadFormError.set('');

    if (this.actividadForm.invalid) {
      this.actividadForm.markAllAsTouched();
      this.actividadFormError.set('El título y la fecha son obligatorios.');
      return;
    }

    const f = this.actividadForm.getRawValue();
    const actividad: Actividad = {
      titulo: f.titulo.trim(),
      fecha: f.fecha,
      hora: f.hora || undefined,
      ubicacion: f.ubicacion.trim() || undefined,
      categoria: f.categoria,
      coste: f.coste ?? 0,
      descripcion: f.descripcion.trim() || undefined,
      participantes: this.actividadParticipantes(),
    };

    const editId = this.editandoActividadId();
    // Al crear, registramos quién la crea (la sesión). Al editar se conserva en el backend.
    const peticion = editId
      ? this.actividadesApi.actualizar(this.nombre, this.creadorEmail, editId, actividad)
      : this.actividadesApi.crear(this.nombre, this.creadorEmail, {
          ...actividad,
          creadoPor: this.auth.user()?.name || this.creadorEmail,
        });

    this.savingActividad.set(true);
    peticion.subscribe({
      next: () => {
        this.savingActividad.set(false);
        this.showActividadForm.set(false);
        this.cargarActividades();
      },
      error: (err: HttpErrorResponse) => {
        this.savingActividad.set(false);
        this.actividadFormError.set(mensajeViaje(err));
      },
    });
  }

  protected eliminarActividad(id: number | undefined): void {
    if (id == null) {
      return;
    }
    this.actividadesApi.eliminar(this.nombre, this.creadorEmail, id).subscribe({
      next: () => this.cargarActividades(),
      error: () => this.actividadesError.set('No hemos podido eliminar la actividad.'),
    });
  }

  // --- Votaciones ---

  protected cargarVotaciones(): void {
    if (!this.nombre || !this.creadorEmail) {
      return;
    }
    this.votacionesError.set('');
    // El votante es el usuario de la sesión (para saber si ya votó).
    this.votacionesApi.listar(this.nombre, this.creadorEmail, this.sessionEmail).subscribe({
      next: (lista) => this.votaciones.set(lista),
      error: () => this.votacionesError.set('No hemos podido cargar las votaciones.'),
    });
  }

  protected abrirVotacionForm(): void {
    this.votacionFormError.set('');
    const fechaDefecto = (this.trip()?.fechaInicio ?? '').slice(0, 10);
    this.votacionForm.reset({
      titulo: '',
      fecha: fechaDefecto,
      hora: '',
      ubicacion: '',
      categoria: 'Ocio',
      coste: null,
      descripcion: '',
    });
    this.showVotacionForm.set(true);
  }

  protected cerrarVotacionForm(): void {
    this.showVotacionForm.set(false);
  }

  protected crearVotacion(): void {
    this.votacionFormError.set('');

    if (this.votacionForm.invalid) {
      this.votacionForm.markAllAsTouched();
      this.votacionFormError.set('El título y la fecha son obligatorios.');
      return;
    }

    const f = this.votacionForm.getRawValue();
    const votacion: Votacion = {
      titulo: f.titulo.trim(),
      fecha: f.fecha,
      hora: f.hora || undefined,
      ubicacion: f.ubicacion.trim() || undefined,
      categoria: f.categoria,
      coste: f.coste ?? 0,
      descripcion: f.descripcion.trim() || undefined,
      creadoPor: this.auth.user()?.name || this.creadorEmail,
    };

    this.savingVotacion.set(true);
    this.votacionesApi.crear(this.nombre, this.creadorEmail, votacion).subscribe({
      next: () => {
        this.savingVotacion.set(false);
        this.showVotacionForm.set(false);
        this.cargarVotaciones();
      },
      error: (err: HttpErrorResponse) => {
        this.savingVotacion.set(false);
        this.votacionFormError.set(mensajeViaje(err));
      },
    });
  }

  protected votar(id: number | undefined, aFavor: boolean): void {
    if (id == null) {
      return;
    }
    this.votacionesApi.votar(this.nombre, this.creadorEmail, id, this.sessionEmail, aFavor).subscribe({
      next: () => this.cargarVotaciones(),
      error: () => this.votacionesError.set('No se ha podido registrar tu voto.'),
    });
  }

  protected convertirVotacion(id: number | undefined): void {
    if (id == null) {
      return;
    }
    this.votacionesApi.convertir(this.nombre, this.creadorEmail, id).subscribe({
      next: () => {
        this.cargarVotaciones();
        this.cargarActividades();
      },
      error: () => this.votacionesError.set('No se ha podido crear la actividad.'),
    });
  }

  protected eliminarVotacion(id: number | undefined): void {
    if (id == null) {
      return;
    }
    this.votacionesApi.eliminar(this.nombre, this.creadorEmail, id).subscribe({
      next: () => this.cargarVotaciones(),
      error: () => this.votacionesError.set('No se ha podido eliminar la votación.'),
    });
  }

  // --- Editar viaje ---

  protected abrirEdit(): void {
    const v = this.trip();
    if (!v) {
      return;
    }
    this.editError.set('');
    this.ciudadesEdit.set([]);
    // El destino actual ya es una ciudad válida guardada: lo damos por seleccionado.
    this.ciudadSeleccionadaEdit.set(v.destino);
    this.editForm.setValue(
      {
        nombre: v.nombre,
        destino: v.destino,
        fechaInicio: (v.fechaInicio ?? '').slice(0, 10),
        fechaFin: (v.fechaFin ?? '').slice(0, 10),
        presupuesto: v.presupuesto ?? null,
      },
      { emitEvent: false },
    );
    this.showEdit.set(true);
  }

  protected cerrarEdit(): void {
    this.showEdit.set(false);
  }

  protected guardarEdit(): void {
    this.editError.set('');

    if (this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      this.editError.set('Rellena todos los campos. El presupuesto debe ser mayor que 0.');
      return;
    }

    // El destino debe ser una ciudad elegida de las sugerencias.
    if (!this.ciudadSeleccionadaEdit() || this.editForm.controls.destino.value !== this.ciudadSeleccionadaEdit()) {
      this.editError.set('Elige un destino de la lista de sugerencias de ciudades.');
      return;
    }

    const f = this.editForm.getRawValue();
    if (f.fechaFin < f.fechaInicio) {
      this.editError.set('La fecha de fin no puede ser anterior a la de inicio.');
      return;
    }

    const viaje: Viaje = {
      nombre: f.nombre.trim(),
      destino: f.destino.trim(),
      fechaInicio: `${f.fechaInicio}T00:00:00`,
      fechaFin: `${f.fechaFin}T00:00:00`,
      presupuesto: f.presupuesto as number,
      creador: { email: this.creadorEmail },
    };

    this.savingEdit.set(true);
    this.tripsApi.actualizar(this.nombre, viaje).subscribe({
      next: () => {
        this.savingEdit.set(false);
        this.showEdit.set(false);
        this.router.navigateByUrl('/trips');
      },
      error: (err: HttpErrorResponse) => {
        this.savingEdit.set(false);
        this.editError.set(mensajeViaje(err));
      },
    });
  }

  // --- Eliminar viaje ---

  protected pedirConfirmacion(): void {
    this.showDeleteConfirm.set(true);
  }

  protected cancelarEliminar(): void {
    this.showDeleteConfirm.set(false);
  }

  protected eliminar(): void {
    this.deleting.set(true);
    this.tripsApi.eliminar(this.nombre, this.creadorEmail).subscribe({
      next: () => {
        this.deleting.set(false);
        this.router.navigateByUrl('/trips');
      },
      error: () => {
        this.deleting.set(false);
        this.showDeleteConfirm.set(false);
        this.error.set('No hemos podido eliminar el viaje. Inténtalo de nuevo más tarde.');
      },
    });
  }
}

/** Milisegundos de "yyyy-MM-dd" + "HH:mm" (sin hora → fin del día, para que siga siendo "próxima" todo el día). */
function fechaHoraMs(fecha: string | undefined, hora: string | undefined): number | null {
  if (!fecha) {
    return null;
  }
  const f = fecha.slice(0, 10);
  const h = hora && /^\d{2}:\d{2}/.test(hora) ? hora.slice(0, 5) : '23:59';
  const ms = new Date(`${f}T${h}:00`).getTime();
  return Number.isNaN(ms) ? null : ms;
}

function startOfDay(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Traduce el error HTTP de las acciones de participantes. */
function mensajeParticipante(err: HttpErrorResponse): string {
  switch (err.status) {
    case 0:
      return 'Servicio no disponible en este momento. Inténtalo de nuevo más tarde.';
    case 404:
      return 'No existe ningún usuario registrado con ese correo. Solo puedes invitar a usuarios de Triplan.';
    default:
      return 'No se ha podido completar la acción. Inténtalo de nuevo más tarde.';
  }
}

/** Traduce el error HTTP al editar/eliminar un viaje. */
function mensajeViaje(err: HttpErrorResponse): string {
  const detalle = err.error?.detail as string | undefined;
  switch (err.status) {
    case 0:
      return 'Servicio no disponible en este momento. Inténtalo de nuevo más tarde.';
    case 400:
      return detalle ?? 'Revisa los datos del viaje e inténtalo de nuevo.';
    case 404:
      return 'No se ha encontrado el viaje.';
    default:
      return 'No hemos podido guardar los cambios. Inténtalo de nuevo más tarde.';
  }
}
