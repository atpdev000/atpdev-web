import { NextRequest, NextResponse } from 'next/server';
import { saveJobPosting, isCompetitorUrl, isGenericPublicationUrl } from '@atpdev/database';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const {
      title,
      entity_name,
      entity_ruc,
      sector_type,
      region,
      category,
      education_level,
      salary_text,
      salary_min,
      salary_max,
      vacancies_count,
      description,
      requirements,
      apply_url,
      bases_pdf_url,
      start_date,
      end_date,
      contact_email,
      contact_phone,
      plan_tier,
      payment_method,
      payment_reference
    } = body;

    // 1. Validaciones básicas
    if (!title || !entity_name || !apply_url || !sector_type) {
      return NextResponse.json(
        { success: false, error: 'Faltan campos obligatorios (Título, Entidad, Enlace de postulación y Régimen)' },
        { status: 400 }
      );
    }

    // 2. Validación de RUC si fue proporcionado
    if (entity_ruc) {
      const cleanRuc = entity_ruc.replace(/\D/g, '');
      if (cleanRuc.length !== 11 || (!cleanRuc.startsWith('10') && !cleanRuc.startsWith('20') && !cleanRuc.startsWith('15') && !cleanRuc.startsWith('17'))) {
        return NextResponse.json(
          { success: false, error: 'El RUC debe tener 11 dígitos numéricos válidos (iniciando en 10 o 20).' },
          { status: 400 }
        );
      }
    }

    // 3. Validación de URL contra agregadores competidores
    if (isCompetitorUrl(apply_url) || (bases_pdf_url && isCompetitorUrl(bases_pdf_url))) {
      return NextResponse.json(
        { success: false, error: 'No se permiten enlaces hacia agregadores externos o portales de terceros. Debe indicar el portal institucional o enlace oficial de bases.' },
        { status: 400 }
      );
    }

    // 4. Preparar requisitos limpios
    const parsedRequirements = Array.isArray(requirements)
      ? requirements
      : (typeof requirements === 'string' ? requirements.split('\n').map((r: string) => r.trim()).filter(Boolean) : []);

    // 4b. Normalizar plan y precio en el servidor (nunca confiar en precio del cliente)
    const normalizedPlan: 'free' | 'destacado' | 'vip' =
      plan_tier === 'vip' ? 'vip' : plan_tier === 'destacado' ? 'destacado' : 'free';
    const planPricePen =
      normalizedPlan === 'vip' ? 69 : normalizedPlan === 'destacado' ? 29 : 0;
    const normalizedPaymentMethod: 'none' | 'yape' | 'plin' =
      normalizedPlan === 'free'
        ? 'none'
        : payment_method === 'plin'
        ? 'plin'
        : 'yape';
    const cleanPaymentRef =
      normalizedPlan === 'free'
        ? undefined
        : String(payment_reference || '').trim().slice(0, 80) || undefined;
    const paymentStatus: 'none' | 'pendiente_pago' =
      normalizedPlan === 'free' ? 'none' : 'pendiente_pago';

    // 5. Guardar la convocatoria en estado 'Pendiente' para moderación previa
    const result = await saveJobPosting({
      title: title.trim(),
      entity_name: entity_name.trim(),
      entity_ruc: entity_ruc?.trim() || '',
      entity_verified: false,
      sector_type: sector_type || 'CAS 1057',
      region: region || 'Nacional / Remoto',
      category: category || 'Administración y Gestión Pública',
      education_level: education_level || 'Técnico / Universitario',
      salary_text: salary_text?.trim() || 'A convenir / Según bases',
      salary_min: Number(salary_min) || undefined,
      salary_max: Number(salary_max) || undefined,
      vacancies_count: Number(vacancies_count) || 1,
      description: description?.trim() || `Convocatoria oficial para ${title} en ${entity_name}. Proceso de selección de personal.`,
      requirements: parsedRequirements.length > 0 ? parsedRequirements : ['Cumplir con el perfil y requisitos estipulados en las bases oficiales.'],
      apply_url: apply_url.trim(),
      bases_pdf_url: bases_pdf_url?.trim() || undefined,
      official_portal_name: `${entity_name.trim()} - Portal Institucional`,
      start_date: start_date || new Date().toISOString().split('T')[0],
      end_date: end_date || new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
      featured: false,
      plan_tier: normalizedPlan,
      plan_price_pen: planPricePen,
      payment_method: normalizedPaymentMethod,
      payment_reference: cleanPaymentRef,
      payment_status: paymentStatus,
      status: 'Pendiente',
      entity_logo: body.entity_logo?.trim() || undefined,
      contact_email: contact_email?.trim() || undefined,
      contact_phone: contact_phone?.trim() || undefined
    });

    if (!result.success || !result.job) {
      return NextResponse.json(
        { success: false, error: result.error || 'No se pudo registrar la solicitud de convocatoria' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message:
        normalizedPlan === 'free'
          ? 'Solicitud recibida para revisión editorial (< 2h)'
          : `Solicitud ${normalizedPlan.toUpperCase()} (S/ ${planPricePen}) registrada. Envía tu comprobante Yape/Plin por WhatsApp para activación prioritaria.`,
      jobId: result.job.id,
      slug: result.job.slug,
      status: 'Pendiente',
      plan_tier: normalizedPlan,
      plan_price_pen: planPricePen,
      payment_status: paymentStatus
    });

  } catch (err: any) {
    console.error('Error en /api/jobs/publish:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Error interno del servidor al procesar la publicación' },
      { status: 500 }
    );
  }
}
