import { NextRequest, NextResponse } from 'next/server'
import { COMPUTING_MONTHS } from '@/lib/computing-archive'

// Configuración de Supabase desde variables de entorno del servidor
const SUPABASE_URL = process.env.SUPABASE_URL
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY

let supabaseDownUntil = 0

function getCuratedFallbackEphemeris(dateStr?: string): Ephemeris {
	const parsed = dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? new Date(`${dateStr}T12:00:00Z`) : new Date()
	const validDate = Number.isNaN(parsed.getTime()) ? new Date() : parsed
	const month = validDate.getUTCMonth() + 1
	const day = validDate.getUTCDate()
	const year = validDate.getUTCFullYear()
	const monthArchive = COMPUTING_MONTHS[month - 1] || COMPUTING_MONTHS[0]
	const entry = monthArchive.entries[(day - 1) % monthArchive.entries.length] || monthArchive.entries[0]
	const histYear = Number.parseInt(entry.year, 10) || 1970
	const nowIso = new Date().toISOString()

	return {
		id: month * 100 + day,
		day,
		month,
		year,
		event: `${entry.title}: ${entry.summary}`,
		display_date: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
		historical_day: day,
		historical_month: month,
		historical_year: histYear,
		created_at: nowIso,
		updated_at: nowIso,
	}
}

// Tipo para la tabla ephemerides
export interface Ephemeris {
	id: number
	day: number
	month: number
	year: number
	event: string
	display_date: string | null
	historical_day: number | null
	historical_month: number | null
	historical_year: number | null
	created_at: string | null
	updated_at: string | null
}

// Función para hacer peticiones a Supabase desde el servidor
async function makeSupabaseRequest(endpoint: string, options: RequestInit = {}) {
	if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
		throw new Error('Variables de entorno de Supabase no configuradas')
	}
	
	const url = `${SUPABASE_URL}/rest/v1${endpoint}`
	
	const response = await fetch(url, {
		...options,
		headers: {
			'apikey': SUPABASE_SERVICE_KEY,
			'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
			'Content-Type': 'application/json',
			'Prefer': 'return=representation',
			...options.headers,
		},
	})

	if (!response.ok) {
		throw new Error(`HTTP error! status: ${response.status}`)
	}

	return response.json()
}

// Función para obtener la efeméride para una fecha específica
async function getEphemerisForDate(date: string): Promise<Ephemeris | null> {
	try {
		if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY || Date.now() < supabaseDownUntil) {
			return getCuratedFallbackEphemeris(date)
		}

		const data = await makeSupabaseRequest(`/ephemerides?display_date=eq.${date}`)

		if (!data || data.length === 0) {
			return getCuratedFallbackEphemeris(date)
		}

		const ephemeris = data[0]
		return ephemeris
	} catch {
		supabaseDownUntil = Date.now() + 5 * 60 * 1000
		return getCuratedFallbackEphemeris(date)
	}
}

// Función para obtener la efeméride para el día actual (ya no se usa, mantenida por compatibilidad)
async function getTodayEphemeris(): Promise<Ephemeris | null> {
	const todayIso = new Date().toISOString().slice(0, 10)
	return await getEphemerisForDate(todayIso)
}



// Handler para GET requests
export async function GET(request: NextRequest) {
	try {
		const { searchParams } = new URL(request.url)
		const date = searchParams.get('date')

		// Si se especifica una fecha, obtener esa efeméride específica
		if (date) {
			const ephemeris = await getEphemerisForDate(date)
			
			if (!ephemeris) {
				return NextResponse.json(
					{ error: 'No se encontró efeméride para la fecha especificada' },
					{ status: 404 }
				)
			}
			
			return NextResponse.json({ data: ephemeris })
		}



		// Por defecto, obtener la efeméride de hoy
		const todayEphemeris = await getTodayEphemeris()
		
		return NextResponse.json({
			data: todayEphemeris || getCuratedFallbackEphemeris()
		})

	} catch (error) {
		console.error('Error en API de efemérides:', error)
		return NextResponse.json(
			{ error: 'Error interno del servidor' },
			{ status: 500 }
		)
	}
} 