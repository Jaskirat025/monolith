import type { Locale } from './locales'

export interface SampleTask { title: string; notes: string; tags: string[] }
export interface SampleNote { title: string; body: string; tags: string[] }
export interface SampleContent {
  tasks: SampleTask[] // exactly 7, in seed order: Q1 presentation, morning run, accountant, study offline-first, Android audit, design Today, README+license
  subtasks: [string, string] // refine narrative arc; export slide deck
  habits: [string, string, string, string, string] // hydration, reading, meditation, running, deep work
  notes: SampleNote[] // exactly 8, in seed order: app architecture, monolith ideas, roadmap draft, meeting notes, reading list, weekly review template, focus rituals, shopping & errands
  sessions: [string, string, string, string] // focus session titles: task0 title, task5 title, task6 title, "Deep Work · deck outline" (translated naturally)
}

export const SAMPLE: Record<Locale, SampleContent> = {
  en: {
    tasks: [
      {
        title: 'Prepare the Q1 presentation',
        notes: 'Board deck · keep it to eight slides and one clear narrative.',
        tags: ['work'],
      },
      {
        title: 'Morning run · 5 km',
        notes: '',
        tags: ['sport'],
      },
      {
        title: 'Call the accountant',
        notes: '',
        tags: ['admin'],
      },
      {
        title: 'Study offline-first architecture',
        notes: 'Read the local-first essay, then write three notes about conflict resolution.',
        tags: ['study'],
      },
      {
        title: 'Android performance audit',
        notes: '',
        tags: ['dev'],
      },
      {
        title: 'Design the Today command center',
        notes: '',
        tags: ['work'],
      },
      {
        title: 'Write the README and license',
        notes: '',
        tags: ['dev'],
      },
    ],
    subtasks: ['Refine the narrative arc', 'Export the slide deck'],
    habits: ['Hydration', 'Reading', 'Meditation', 'Running', 'Deep Work'],
    notes: [
      {
        title: 'App architecture',
        body: [
          '## Layers',
          '- [x] Local database (Dexie)',
          '- [x] Task, habit and note schemas',
          '- [ ] JSON offline backup',
          '',
          'Sync stays private: the app never calls a server unless Gist sync is enabled.',
        ].join('\n'),
        tags: ['work'],
      },
      {
        title: 'Monolith ideas',
        body: [
          '- Focus timer inside each task',
          '- Unified annual heatmap',
          '- Instant omni-bar capture',
          '- Private Gist sync',
        ].join('\n'),
        tags: ['ideas'],
      },
      {
        title: 'Roadmap draft',
        body: [
          '1. Set up the UI and the design system',
          '2. Note module with checklists',
          '3. Habit tracking and streak engine',
          '4. Today dashboard and weekly review',
        ].join('\n'),
        tags: ['roadmap'],
      },
      {
        title: 'Meeting notes',
        body: 'Reviewed the local database, query performance and the JSON backup. Roadmap v1.0 is ready for testing. Next step: measure the cold start on a mid-range Android device.',
        tags: ['design'],
      },
      {
        title: 'Reading list',
        body: [
          '- [ ] Local-first software',
          '- [ ] The humane interface',
          '- [x] Refactoring UI',
        ].join('\n'),
        tags: ['personal'],
      },
      {
        title: 'Weekly review template',
        body: [
          '## Wins',
          '## Open loops',
          '- [ ] Move unfinished tasks',
          '- [ ] Pick one habit to protect',
        ].join('\n'),
        tags: ['review'],
      },
      {
        title: 'Focus rituals',
        body: 'One session before inbox. Phone face down. Close the loop in the notes before the timer ends.',
        tags: ['focus'],
      },
      {
        title: 'Shopping & errands',
        body: [
          '- [ ] Coffee beans',
          '- [ ] Printer paper',
          '- [ ] Pick up the dry cleaning',
        ].join('\n'),
        tags: ['personal'],
      },
    ],
    sessions: [
      'Prepare the Q1 presentation',
      'Design the Today command center',
      'Write the README and license',
      'Deep Work · deck outline',
    ],
  },
  it: {
    tasks: [
      {
        title: 'Prepara la presentazione del Q1',
        notes: 'Presentazione al CdA · otto slide e una narrazione chiara.',
        tags: ['lavoro'],
      },
      {
        title: 'Corsa mattutina · 5 km',
        notes: '',
        tags: ['sport'],
      },
      {
        title: 'Chiama il commercialista',
        notes: '',
        tags: ['amministrazione'],
      },
      {
        title: `Studia l'architettura offline-first`,
        notes: 'Leggi il saggio local-first, poi scrivi tre appunti sulla risoluzione dei conflitti.',
        tags: ['studio'],
      },
      {
        title: 'Audit delle prestazioni Android',
        notes: '',
        tags: ['dev'],
      },
      {
        title: 'Progetta il centro di comando di Oggi',
        notes: '',
        tags: ['lavoro'],
      },
      {
        title: 'Scrivi il README e la licenza',
        notes: '',
        tags: ['dev'],
      },
    ],
    subtasks: [`Rifinisci l'arco narrativo`, 'Esporta la presentazione'],
    habits: ['Idratazione', 'Lettura', 'Meditazione', 'Corsa', 'Lavoro profondo'],
    notes: [
      {
        title: `Architettura dell'app`,
        body: [
          '## Livelli',
          '- [x] Database locale (Dexie)',
          '- [x] Schemi di task, abitudini e note',
          '- [ ] Backup offline in JSON',
          '',
          `La sincronizzazione resta privata: l'app non contatta alcun server se non è attiva la sincronizzazione Gist.`,
        ].join('\n'),
        tags: ['lavoro'],
      },
      {
        title: 'Idee per Monolith',
        body: [
          '- Timer di focus in ogni attività',
          '- Mappa di calore annuale unificata',
          '- Acquisizione istantanea dalla omnibar',
          '- Sincronizzazione privata via Gist',
        ].join('\n'),
        tags: ['idee'],
      },
      {
        title: 'Bozza della roadmap',
        body: [
          `1. Configura l'interfaccia e il design system`,
          '2. Modulo note con checklist',
          '3. Monitoraggio delle abitudini e motore delle serie',
          '4. Dashboard di Oggi e revisione settimanale',
        ].join('\n'),
        tags: ['roadmap'],
      },
      {
        title: 'Note della riunione',
        body: `Esaminati il database locale, le prestazioni delle query e il backup JSON. La roadmap v1.0 è pronta per i test. Prossimo passo: misurare l'avvio a freddo su un dispositivo Android di fascia media.`,
        tags: ['design'],
      },
      {
        title: 'Lista di lettura',
        body: [
          '- [ ] Software local-first',
          `- [ ] L'interfaccia umana`,
          '- [x] Refactoring UI',
        ].join('\n'),
        tags: ['personale'],
      },
      {
        title: 'Modello di revisione settimanale',
        body: [
          '## Successi',
          '## Questioni aperte',
          '- [ ] Sposta le attività non concluse',
          `- [ ] Scegli un'abitudine da proteggere`,
        ].join('\n'),
        tags: ['revisione'],
      },
      {
        title: 'Rituali di concentrazione',
        body: 'Una sessione prima della posta in arrivo. Telefono a faccia in giù. Chiudi il ciclo nelle note prima che scada il timer.',
        tags: ['concentrazione'],
      },
      {
        title: 'Commissioni e spesa',
        body: [
          '- [ ] Caffè in grani',
          '- [ ] Carta per la stampante',
          '- [ ] Ritira il lavaggio a secco',
        ].join('\n'),
        tags: ['personale'],
      },
    ],
    sessions: [
      'Prepara la presentazione del Q1',
      'Progetta il centro di comando di Oggi',
      'Scrivi il README e la licenza',
      'Lavoro profondo · scaletta della presentazione',
    ],
  },
  es: {
    tasks: [
      {
        title: 'Prepara la presentación del Q1',
        notes: 'Presentación al consejo · ocho diapositivas y una narrativa clara.',
        tags: ['trabajo'],
      },
      {
        title: 'Carrera matutina · 5 km',
        notes: '',
        tags: ['deporte'],
      },
      {
        title: 'Llama al contable',
        notes: '',
        tags: ['administracion'],
      },
      {
        title: 'Estudia la arquitectura offline-first',
        notes: 'Lee el ensayo local-first y luego escribe tres notas sobre la resolución de conflictos.',
        tags: ['estudio'],
      },
      {
        title: 'Auditoría de rendimiento en Android',
        notes: '',
        tags: ['dev'],
      },
      {
        title: 'Diseña el centro de comando de Hoy',
        notes: '',
        tags: ['trabajo'],
      },
      {
        title: 'Escribe el README y la licencia',
        notes: '',
        tags: ['dev'],
      },
    ],
    subtasks: ['Refina el arco narrativo', 'Exporta la presentación'],
    habits: ['Hidratación', 'Lectura', 'Meditación', 'Correr', 'Trabajo profundo'],
    notes: [
      {
        title: 'Arquitectura de la app',
        body: [
          '## Capas',
          '- [x] Base de datos local (Dexie)',
          '- [x] Esquemas de tareas, hábitos y notas',
          '- [ ] Copia de seguridad offline en JSON',
          '',
          'La sincronización sigue siendo privada: la app nunca llama a un servidor salvo que se active la sincronización con Gist.',
        ].join('\n'),
        tags: ['trabajo'],
      },
      {
        title: 'Ideas para Monolith',
        body: [
          '- Temporizador de enfoque en cada tarea',
          '- Mapa de calor anual unificado',
          '- Captura instantánea desde la barra universal',
          '- Sincronización privada con Gist',
        ].join('\n'),
        tags: ['ideas'],
      },
      {
        title: 'Borrador de la hoja de ruta',
        body: [
          '1. Configura la interfaz y el sistema de diseño',
          '2. Módulo de notas con listas de verificación',
          '3. Seguimiento de hábitos y motor de rachas',
          '4. Panel de Hoy y revisión semanal',
        ].join('\n'),
        tags: ['hoja-de-ruta'],
      },
      {
        title: 'Notas de la reunión',
        body: 'Revisamos la base de datos local, el rendimiento de las consultas y la copia de seguridad JSON. La hoja de ruta v1.0 está lista para probarse. Siguiente paso: medir el arranque en frío en un Android de gama media.',
        tags: ['diseno'],
      },
      {
        title: 'Lista de lectura',
        body: [
          '- [ ] Software local-first',
          '- [ ] La interfaz humana',
          '- [x] Refactoring UI',
        ].join('\n'),
        tags: ['personal'],
      },
      {
        title: 'Plantilla de revisión semanal',
        body: [
          '## Logros',
          '## Asuntos pendientes',
          '- [ ] Mueve las tareas sin terminar',
          '- [ ] Elige un hábito que proteger',
        ].join('\n'),
        tags: ['revision'],
      },
      {
        title: 'Rituales de concentración',
        body: 'Una sesión antes del correo. Teléfono boca abajo. Cierra el bucle en las notas antes de que termine el temporizador.',
        tags: ['concentracion'],
      },
      {
        title: 'Compras y recados',
        body: [
          '- [ ] Café en grano',
          '- [ ] Papel para la impresora',
          '- [ ] Recoge la tintorería',
        ].join('\n'),
        tags: ['personal'],
      },
    ],
    sessions: [
      'Prepara la presentación del Q1',
      'Diseña el centro de comando de Hoy',
      'Escribe el README y la licencia',
      'Trabajo profundo · esquema de la presentación',
    ],
  },
  fr: {
    tasks: [
      {
        title: 'Prépare la présentation du T1',
        notes: 'Présentation au conseil · huit diapositives et un récit clair.',
        tags: ['travail'],
      },
      {
        title: 'Course matinale · 5 km',
        notes: '',
        tags: ['sport'],
      },
      {
        title: 'Appelle le comptable',
        notes: '',
        tags: ['administration'],
      },
      {
        title: `Étudie l'architecture offline-first`,
        notes: `Lis l'essai local-first, puis rédige trois notes sur la résolution des conflits.`,
        tags: ['etude'],
      },
      {
        title: 'Audit des performances Android',
        notes: '',
        tags: ['dev'],
      },
      {
        title: `Conçois le centre de commande Aujourd'hui`,
        notes: '',
        tags: ['travail'],
      },
      {
        title: 'Rédige le README et la licence',
        notes: '',
        tags: ['dev'],
      },
    ],
    subtasks: [`Affine l'arc narratif`, 'Exporte la présentation'],
    habits: ['Hydratation', 'Lecture', 'Méditation', 'Course', 'Travail en profondeur'],
    notes: [
      {
        title: `Architecture de l'app`,
        body: [
          '## Couches',
          '- [x] Base de données locale (Dexie)',
          '- [x] Schémas des tâches, habitudes et notes',
          '- [ ] Sauvegarde hors ligne en JSON',
          '',
          `La synchronisation reste privée : l'app n'appelle jamais de serveur sauf si la synchro Gist est activée.`,
        ].join('\n'),
        tags: ['travail'],
      },
      {
        title: 'Idées pour Monolith',
        body: [
          '- Minuteur de concentration dans chaque tâche',
          '- Carte de chaleur annuelle unifiée',
          `- Capture instantanée depuis l'omnibar`,
          '- Synchronisation privée via Gist',
        ].join('\n'),
        tags: ['idees'],
      },
      {
        title: 'Brouillon de feuille de route',
        body: [
          `1. Mettre en place l'interface et le design system`,
          '2. Module de notes avec listes de contrôle',
          '3. Suivi des habitudes et moteur de séries',
          `4. Tableau de bord Aujourd'hui et bilan hebdomadaire`,
        ].join('\n'),
        tags: ['feuille-de-route'],
      },
      {
        title: 'Notes de réunion',
        body: 'Passé en revue la base de données locale, les performances des requêtes et la sauvegarde JSON. La feuille de route v1.0 est prête pour les tests. Prochaine étape : mesurer le démarrage à froid sur un Android de milieu de gamme.',
        tags: ['conception'],
      },
      {
        title: 'Liste de lecture',
        body: [
          '- [ ] Logiciel local-first',
          `- [ ] L'interface humaine`,
          '- [x] Refactoring UI',
        ].join('\n'),
        tags: ['personnel'],
      },
      {
        title: 'Modèle de bilan hebdomadaire',
        body: [
          '## Victoires',
          '## Points en suspens',
          '- [ ] Déplacer les tâches inachevées',
          '- [ ] Choisir une habitude à protéger',
        ].join('\n'),
        tags: ['bilan'],
      },
      {
        title: 'Rituels de concentration',
        body: 'Une session avant la boîte de réception. Téléphone face contre table. Termine le point en cours dans les notes avant la fin du minuteur.',
        tags: ['concentration'],
      },
      {
        title: 'Courses et démarches',
        body: [
          '- [ ] Grains de café',
          `- [ ] Papier pour l'imprimante`,
          '- [ ] Récupérer le pressing',
        ].join('\n'),
        tags: ['personnel'],
      },
    ],
    sessions: [
      'Prépare la présentation du T1',
      `Conçois le centre de commande Aujourd'hui`,
      'Rédige le README et la licence',
      'Travail en profondeur · plan de la présentation',
    ],
  },
  de: {
    tasks: [
      {
        title: 'Q1-Präsentation vorbereiten',
        notes: 'Vorstandspräsentation · acht Folien und eine klare Erzählung.',
        tags: ['arbeit'],
      },
      {
        title: 'Morgenlauf · 5 km',
        notes: '',
        tags: ['sport'],
      },
      {
        title: 'Buchhalter anrufen',
        notes: '',
        tags: ['verwaltung'],
      },
      {
        title: 'Offline-First-Architektur lernen',
        notes: 'Lies den Local-First-Aufsatz und schreibe dann drei Notizen zur Konfliktlösung.',
        tags: ['studium'],
      },
      {
        title: 'Android-Performance-Audit',
        notes: '',
        tags: ['dev'],
      },
      {
        title: 'Die Today-Kommandozentrale entwerfen',
        notes: '',
        tags: ['arbeit'],
      },
      {
        title: 'README und Lizenz schreiben',
        notes: '',
        tags: ['dev'],
      },
    ],
    subtasks: ['Erzählbogen schärfen', 'Foliendeck exportieren'],
    habits: ['Trinken', 'Lesen', 'Meditation', 'Laufen', 'Konzentriertes Arbeiten'],
    notes: [
      {
        title: 'App-Architektur',
        body: [
          '## Schichten',
          '- [x] Lokale Datenbank (Dexie)',
          '- [x] Schemas für Aufgaben, Gewohnheiten und Notizen',
          '- [ ] Offline-Backup als JSON',
          '',
          'Die Synchronisierung bleibt privat: Die App ruft nie einen Server auf, außer Gist-Sync ist aktiviert.',
        ].join('\n'),
        tags: ['arbeit'],
      },
      {
        title: 'Monolith-Ideen',
        body: [
          '- Fokus-Timer in jeder Aufgabe',
          '- Vereinheitlichte Jahres-Heatmap',
          '- Sofortige Erfassung über die Omnibar',
          '- Privater Gist-Sync',
        ].join('\n'),
        tags: ['ideen'],
      },
      {
        title: 'Fahrplan-Entwurf',
        body: [
          '1. UI und Designsystem einrichten',
          '2. Notizmodul mit Checklisten',
          '3. Gewohnheits-Tracking und Serien-Engine',
          '4. Today-Dashboard und Wochenrückblick',
        ].join('\n'),
        tags: ['fahrplan'],
      },
      {
        title: 'Besprechungsnotizen',
        body: 'Lokale Datenbank, Abfrageleistung und das JSON-Backup besprochen. Fahrplan v1.0 ist testbereit. Nächster Schritt: Kaltstart auf einem Android-Gerät der Mittelklasse messen.',
        tags: ['design'],
      },
      {
        title: 'Leseliste',
        body: [
          '- [ ] Local-First-Software',
          '- [ ] Die humane Schnittstelle',
          '- [x] Refactoring UI',
        ].join('\n'),
        tags: ['privat'],
      },
      {
        title: 'Vorlage für den Wochenrückblick',
        body: [
          '## Erfolge',
          '## Offene Punkte',
          '- [ ] Unerledigte Aufgaben verschieben',
          '- [ ] Eine Gewohnheit wählen, die geschützt wird',
        ].join('\n'),
        tags: ['rueckblick'],
      },
      {
        title: 'Fokusrituale',
        body: 'Eine Session vor dem Posteingang. Telefon mit dem Display nach unten. Den offenen Punkt in den Notizen abschließen, bevor der Timer endet.',
        tags: ['fokus'],
      },
      {
        title: 'Einkäufe und Besorgungen',
        body: [
          '- [ ] Kaffeebohnen',
          '- [ ] Druckerpapier',
          '- [ ] Reinigung abholen',
        ].join('\n'),
        tags: ['privat'],
      },
    ],
    sessions: [
      'Q1-Präsentation vorbereiten',
      'Die Today-Kommandozentrale entwerfen',
      'README und Lizenz schreiben',
      'Konzentriertes Arbeiten · Gliederung des Foliendecks',
    ],
  },
  pt: {
    tasks: [
      {
        title: 'Prepare a apresentação do T1',
        notes: 'Apresentação para a diretoria · oito slides e uma narrativa clara.',
        tags: ['trabalho'],
      },
      {
        title: 'Corrida matinal · 5 km',
        notes: '',
        tags: ['esporte'],
      },
      {
        title: 'Ligue para o contador',
        notes: '',
        tags: ['administracao'],
      },
      {
        title: 'Estude arquitetura offline-first',
        notes: 'Leia o ensaio local-first e depois escreva três notas sobre resolução de conflitos.',
        tags: ['estudo'],
      },
      {
        title: 'Auditoria de desempenho no Android',
        notes: '',
        tags: ['dev'],
      },
      {
        title: 'Projete o centro de comando Hoje',
        notes: '',
        tags: ['trabalho'],
      },
      {
        title: 'Escreva o README e a licença',
        notes: '',
        tags: ['dev'],
      },
    ],
    subtasks: ['Refine o arco narrativo', 'Exporte a apresentação'],
    habits: ['Hidratação', 'Leitura', 'Meditação', 'Corrida', 'Trabalho profundo'],
    notes: [
      {
        title: 'Arquitetura do app',
        body: [
          '## Camadas',
          '- [x] Banco de dados local (Dexie)',
          '- [x] Esquemas de tarefas, hábitos e notas',
          '- [ ] Backup offline em JSON',
          '',
          'A sincronização continua privada: o app nunca chama um servidor, a menos que a sincronização via Gist esteja ativada.',
        ].join('\n'),
        tags: ['trabalho'],
      },
      {
        title: 'Ideias para o Monolith',
        body: [
          '- Timer de foco dentro de cada tarefa',
          '- Mapa de calor anual unificado',
          '- Captura instantânea pela barra universal',
          '- Sincronização privada via Gist',
        ].join('\n'),
        tags: ['ideias'],
      },
      {
        title: 'Rascunho do roteiro',
        body: [
          '1. Configure a interface e o design system',
          '2. Módulo de notas com listas de verificação',
          '3. Acompanhamento de hábitos e motor de sequências',
          '4. Painel Hoje e revisão semanal',
        ].join('\n'),
        tags: ['roteiro'],
      },
      {
        title: 'Notas da reunião',
        body: 'Revisamos o banco de dados local, o desempenho das consultas e o backup em JSON. O roteiro v1.0 está pronto para testes. Próximo passo: medir a inicialização a frio em um Android intermediário.',
        tags: ['design'],
      },
      {
        title: 'Lista de leitura',
        body: [
          '- [ ] Software local-first',
          '- [ ] A interface humana',
          '- [x] Refactoring UI',
        ].join('\n'),
        tags: ['pessoal'],
      },
      {
        title: 'Modelo de revisão semanal',
        body: [
          '## Vitórias',
          '## Pendências',
          '- [ ] Mova as tarefas inacabadas',
          '- [ ] Escolha um hábito para proteger',
        ].join('\n'),
        tags: ['revisao'],
      },
      {
        title: 'Rituais de foco',
        body: 'Uma sessão antes da caixa de entrada. Celular virado para baixo. Feche o ciclo nas notas antes que o timer acabe.',
        tags: ['foco'],
      },
      {
        title: 'Compras e tarefas',
        body: [
          '- [ ] Grãos de café',
          '- [ ] Papel para a impressora',
          '- [ ] Retire a roupa da lavanderia',
        ].join('\n'),
        tags: ['pessoal'],
      },
    ],
    sessions: [
      'Prepare a apresentação do T1',
      'Projete o centro de comando Hoje',
      'Escreva o README e a licença',
      'Trabalho profundo · esboço da apresentação',
    ],
  },
}

export const sampleContent = (locale: Locale): SampleContent => SAMPLE[locale] ?? SAMPLE.en
