export interface Enhet {
  organisasjonsnummer: string
  navn: string
  organisasjonsform: {
    kode: string
    beskrivelse: string
  }
  naeringskode1?: {
    kode: string
    beskrivelse: string
  }
  registreringsdatoEnhetsregisteret: string
  forretningsadresse?: {
    adresse?: string[]
    postnummer?: string
    poststed?: string
    kommune?: string
    land?: string
  }
  hjemmeside?: string
  telefon?: string
  mobil?: string
  epostadresse?: string
  konkurs: boolean
  underAvvikling: boolean
}

export interface BrregResponse {
  _embedded?: {
    enheter: Enhet[]
  }
  page: {
    size: number
    totalElements: number
    totalPages: number
    number: number
  }
}

export type BrregSortOption =
  | 'registreringsdatoEnhetsregisteret,desc'
  | 'registreringsdatoEnhetsregisteret,asc'
  | 'navn,asc'
  | 'navn,desc'

export interface EnhetRolle {
  type: { kode: string; beskrivelse: string }
  person?: {
    navn: { fornavn?: string; mellomnavn?: string; etternavn?: string }
    fodselsdato?: string
    erDoed?: boolean
  }
  enhet?: {
    organisasjonsnummer: string
    navn?: string
  }
  fratraadt: boolean
  avregistrert: boolean
}

export interface EnhetRollegruppe {
  type: { kode: string; beskrivelse: string }
  roller: EnhetRolle[]
}

export interface EnhetRollerResponse {
  rollegrupper?: EnhetRollegruppe[]
}
