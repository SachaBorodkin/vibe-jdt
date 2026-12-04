// Plan type d'un rapport de projet ETML + contrôle de ce qui est rédigé.

export const SECTIONS = [
  {
    n: '1',
    title: 'Spécifications',
    hint: 'Présente le projet : contexte, objectifs, périmètre et conditions de réussite.',
    children: [
      { n: '1.1', title: 'Titre', hint: 'Un titre court et pertinent, reprise ou complément du titre de la page de garde.' },
      {
        n: '1.2',
        title: 'Description',
        hint: "Contexte, situation et raisons du lancement du projet : le lecteur doit comprendre les motivations.",
      },
      {
        n: '1.3',
        title: 'Matériel et logiciels à disposition',
        hint: "Ce qui est nécessaire pour démarrer : postes, outils, licences, accès, documentation.",
      },
      {
        n: '1.4',
        title: 'Prérequis',
        hint: 'Compétences, connaissances et formation minimum pour être à même de réaliser le projet.',
      },
      {
        n: '1.5',
        title: 'Cahier des charges',
        hint: 'Objectifs SMART, utilisateurs, fonctionnalités, contraintes.',
        children: [
          {
            n: '1.5.1',
            title: 'Objectifs et portée du projet (objectifs SMART)',
            hint: 'Réponds à CQQCOQP : combien, quoi, qui, comment, où, quand, pourquoi.',
          },
          {
            n: '1.5.2',
            title: 'Caractéristiques des utilisateurs et impacts',
            hint: "Profils des utilisateurs et conséquences sur la conception (couleurs, ergonomie, utilisation).",
          },
          {
            n: '1.5.3',
            title: 'Fonctionnalités requises (du point de vue de l’utilisateur)',
            hint: "Mode d'emploi du produit : tout ce que l'utilisateur pourra faire.",
          },
          {
            n: '1.5.4',
            title: 'Contraintes',
            hint: "Sécurité, sauvegardes, disponibilité, système utilisé, interfaces avec d'autres logiciels.",
          },
          {
            n: '1.5.5',
            title: "Travail à réaliser par l’apprenti",
            hint: 'À quoi doit ressembler le travail produit, ce qu’il faudra rendre.',
          },
          {
            n: '1.5.6',
            title: 'Si le temps le permet…',
            hint: 'Objectifs complémentaires au cas où le projet serait trop peu ambitieux pour le temps imparti.',
          },
          {
            n: '1.5.7',
            title: 'Méthodes de validation des solutions',
            hint: 'Comment les tests seront entrepris, quels tests doivent être effectués.',
          },
        ],
      },
      {
        n: '1.6',
        title: 'Les points suivants seront évalués',
        hint: 'Rapport, planifications, journal de travail, code et commentaires, documentations de mise en œuvre et d’utilisation.',
      },
      {
        n: '1.7',
        title: 'Validation et conditions de réussite',
        hint: 'Compréhension du travail, possibilité de transmettre le travail, état de fonctionnement du produit livré.',
      },
    ],
  },
  {
    n: '2',
    title: 'Planification initiale',
    hint: "Planning d'origine : dates de début et de fin, vacances et congés, liste des tâches (ou GANTT), jalons, durée totale. Reporte chaque mise à jour datée.",
  },
  {
    n: '3',
    title: 'Analyse',
    hint: 'Difficultés potentielles et solutions : compétences à acquérir, matériel, recherches, travail en équipe.',
    children: [
      { n: '3.1', title: 'Opportunités', hint: 'Liste des difficultés potentielles de tout ordre et des solutions possibles.' },
      {
        n: '3.2',
        title: 'Document d’analyse et conception',
        hint: 'Fonctionnement détaillé, schémas, cas particuliers, découpage en modules, dictionnaire des données, MCD / MLD.',
      },
      {
        n: '3.3',
        title: 'Conception des tests',
        hint: 'Stratégie de test : qui, quand, avec quelles données, dans quel ordre.',
      },
      {
        n: '3.4',
        title: 'Planification détaillée',
        hint: 'Tâches et sous-tâches, dépendances, durées, situées par rapport à la planification initiale.',
      },
    ],
  },
  {
    n: '4',
    title: 'Réalisation',
    hint: 'Cette partie doit permettre à un tiers de reproduire ou de reprendre le projet.',
    children: [
      {
        n: '4.1',
        title: 'Dossier de réalisation',
        hint: 'Versions des outils, configurations, code source commenté, modèle physique des données, arborescence, choix justifiés.',
      },
      {
        n: '4.2',
        title: 'Modifications',
        hint: 'Historique des modifications demandées aux spécifications : date, raison, description.',
      },
    ],
  },
  {
    n: '5',
    title: 'Tests',
    hint: 'Bilan des tests effectués et des bugs rencontrés.',
    children: [
      {
        n: '5.1',
        title: 'Dossier des tests',
        hint: 'Qui, quand, avec quelles données ; tableau des tests et résultats ; bugs, date de découverte et état.',
      },
    ],
  },
  {
    n: '6',
    title: 'Conclusion',
    hint: 'Bilan des fonctionnalités, de la planification et bilan personnel.',
    children: [
      {
        n: '6.1',
        title: 'Bilan des fonctionnalités demandées',
        hint: 'Reprise point par point des spécifications : atteintes ou non, et pourquoi.',
      },
      {
        n: '6.2',
        title: 'Bilan de la planification',
        hint: 'Tâches en retard ou en avance, écarts entre planifications et journal de travail.',
      },
      {
        n: '6.3',
        title: 'Bilan personnel',
        hint: 'À garder, à faire différemment, ce que le projet a appris, suite à donner, remerciements.',
      },
    ],
  },
  {
    n: '7',
    title: 'Divers',
    hint: 'Journal de travail, bibliographie et webographie.',
    children: [
      {
        n: '7.1',
        title: 'Journal de travail',
        hint: 'Date, activité (de quoi reproduire le cheminement), durée, liens et références externes.',
      },
      { n: '7.2', title: 'Bibliographie', hint: 'Livres, revues et publications utilisés durant le projet.' },
      { n: '7.3', title: 'Webographie', hint: 'Sites Internet consultés durant le projet.' },
    ],
  },
  {
    n: '8',
    title: 'Annexes',
    hint: "Listing du code, guides d'utilisation, configuration des équipements, extraits de documentation.",
  },
]

/** Toutes les sections attendues, à plat, dans l'ordre du document. */
export const FLAT = (() => {
  const out = []
  const walk = (list) => {
    for (const s of list) {
      out.push({ n: s.n, title: s.title, hint: s.hint || '', level: s.n.split('.').length })
      if (s.children) walk(s.children)
    }
  }
  walk(SECTIONS)
  return out
})()

const HINT_PREFIX = 'À compléter'

/** Squelette Markdown du plan type, avec un rappel sous chaque titre. */
export function buildTemplate() {
  const out = [
    '<!-- Rapport de projet — plan type ETML. Rédige en Markdown ; supprime la ligne « À compléter » une fois la section écrite. -->',
    '',
  ]

  const emit = (list, level) => {
    for (const section of list) {
      out.push(`${'#'.repeat(Math.min(level, 6))} ${section.n} ${section.title}`, '')
      if (section.hint) out.push(`> **${HINT_PREFIX}** — ${section.hint}`, '')
      if (section.children) emit(section.children, level + 1)
    }
  }

  emit(SECTIONS, 1)
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n'
}

const WORD = /[\p{L}\p{N}]/u

/** Compte les mots d'un texte, sans la syntaxe Markdown ni les rappels du plan. */
export function countWords(text) {
  const clean = String(text || '')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/^\s*>\s*\*\*À compléter\*\*.*$/gim, ' ')
    .replace(/[#>*_`~|[\]()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!clean) return 0
  return clean.split(' ').filter((w) => WORD.test(w)).length
}

/** Titres du document, hors blocs de code. */
function headings(lines) {
  const found = []
  let inFence = false
  lines.forEach((line, index) => {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence
      return
    }
    if (inFence) return
    const m = line.match(/^\s*(#{1,6})\s+(.+?)\s*#*\s*$/)
    if (m) found.push({ level: m[1].length, text: m[2].replace(/[*_`~]/g, '').trim(), index })
  })
  return found
}

/**
 * Plan du rapport, construit à partir des titres du document (et non d'un plan type) :
 * chaque titre devient une entrée, à la profondeur de son niveau Markdown.
 * Un chapitre compte aussi le texte de ses sous-sections.
 * @returns {{
 *   tree: object[], sections: object[], done: number, total: number,
 *   words: number, chars: number, minutes: number, progress: number, issues: number
 * }}
 */
export function analysis(src) {
  const text = String(src || '')
  const lines = text.replace(/\r\n?/g, '\n').split('\n')
  const found = headings(lines)

  // Texte propre à chaque titre : la prose située entre ce titre et le suivant.
  const nodes = found.map((h, i) => {
    const end = i + 1 < found.length ? found[i + 1].index : lines.length
    const body = lines.slice(h.index + 1, end).join('\n')
    const num = h.text.match(/^(\d+(?:\.\d+)*)[\s.)]\s*/)
    return {
      id: `${i}-${h.text}`,
      n: num ? num[1] : '',
      title: num ? h.text.slice(num[0].length).trim() : h.text,
      level: h.level,
      depth: 0,
      hint: '',
      index: h.index,
      words: countWords(body),
      ownWords: countWords(body),
      status: 'empty',
      children: [],
    }
  })

  const tree = []
  const stack = []
  for (const node of nodes) {
    while (stack.length && stack[stack.length - 1].level >= node.level) stack.pop()
    const parent = stack[stack.length - 1]
    if (parent) {
      node.depth = parent.depth + 1
      parent.children.push(node)
    } else {
      tree.push(node)
    }
    stack.push(node)
  }

  // Un chapitre est « rédigé » dès que son texte ou celui de ses sous-sections l'est.
  const measure = (node) => {
    node.words = node.ownWords + node.children.reduce((sum, child) => sum + measure(child), 0)
    node.status = node.words === 0 ? 'empty' : node.words < 12 ? 'short' : 'ok'
    return node.words
  }
  tree.forEach(measure)

  const sections = []
  const walk = (list) => {
    for (const s of list) {
      sections.push(s)
      walk(s.children)
    }
  }
  walk(tree)

  // Le total porte sur la prose : les titres et les rappels « À compléter » ne comptent pas.
  const words = countWords(text.replace(/^\s*#{1,6}\s+.*$/gm, ' '))
  const done = sections.filter((s) => s.status === 'ok').length
  return {
    tree,
    sections,
    done,
    total: sections.length,
    words,
    chars: text.length,
    minutes: Math.max(1, Math.ceil(words / 200)),
    progress: sections.length ? Math.round((done / sections.length) * 100) : 0,
    issues: sections.length - done,
  }
}
