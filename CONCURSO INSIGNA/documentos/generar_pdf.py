import os
import sys
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.colors import HexColor
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, Image
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

# ── Paleta de Colores de la Marca ──
BG_DARK = HexColor('#151515')
CARD_DARK = HexColor('#1E1E1E')
CARD_SUBTLE = HexColor('#252525')
BORDER_SUBTLE = HexColor('#2E2E2E')
BORDER_LIME = HexColor('#B4F556')
ACCENT_GREEN = HexColor('#B4F556')
TEXT_LIGHT = HexColor('#F8F8F8')
TEXT_MUTED = HexColor('#A0A0A0')
TEXT_DARK = HexColor('#151515')
GOLD = HexColor('#E5A910')
BLUE = HexColor('#1AA3FF')

def draw_background_and_footer(canvas, doc):
    canvas.saveState()
    # Fondo total oscuro
    canvas.setFillColor(BG_DARK)
    canvas.rect(0, 0, doc.pagesize[0], doc.pagesize[1], fill=True, stroke=False)
    
    # Línea decorativa y footer
    canvas.setStrokeColor(BORDER_SUBTLE)
    canvas.setLineWidth(0.75)
    canvas.line(36, 36, doc.pagesize[0] - 36, 36)
    
    canvas.setFont('Helvetica', 7.5)
    canvas.setFillColor(TEXT_MUTED)
    canvas.drawString(36, 22, "Bases Oficiales · Concurso Insignia CAMVER 2027 · Grupo Guías y Scouts Santa Isabel de Hungría")
    
    page_str = f"Página {doc.page} de 2"
    canvas.drawRightString(doc.pagesize[0] - 36, 22, page_str)
    canvas.restoreState()

def build_pdf(filename="documentos/bases_concurso_camver_2027.pdf"):
    os.makedirs(os.path.dirname(filename), exist_ok=True)
    doc = SimpleDocTemplate(
        filename,
        pagesize=letter,
        leftMargin=36,
        rightMargin=36,
        topMargin=32,
        bottomMargin=46
    )

    page_width = letter[0] - 72  # 540 pt usable

    styles = getSampleStyleSheet()

    # Estilos de párrafo
    brand_title = ParagraphStyle(
        'BrandTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10.5,
        leading=13,
        textColor=TEXT_LIGHT
    )
    brand_sub = ParagraphStyle(
        'BrandSub',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=7.5,
        leading=10,
        textColor=TEXT_MUTED
    )
    header_badge = ParagraphStyle(
        'HeaderBadge',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=7.5,
        leading=10,
        textColor=TEXT_DARK,
        alignment=1
    )

    hero_tag = ParagraphStyle(
        'HeroTag',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=7,
        leading=9,
        textColor=TEXT_DARK
    )
    hero_title = ParagraphStyle(
        'HeroTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=17,
        leading=20,
        textColor=TEXT_LIGHT
    )
    hero_sub = ParagraphStyle(
        'HeroSub',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=12,
        textColor=TEXT_MUTED
    )

    sec_title = ParagraphStyle(
        'SecTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=13,
        textColor=TEXT_LIGHT
    )
    sec_num = ParagraphStyle(
        'SecNum',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=7.5,
        leading=9,
        textColor=ACCENT_GREEN,
        alignment=1
    )

    body_text = ParagraphStyle(
        'BodyText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=12,
        textColor=TEXT_LIGHT
    )
    body_muted = ParagraphStyle(
        'BodyMuted',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8,
        leading=11,
        textColor=TEXT_MUTED
    )

    story = []

    # ── HEADER CON LOGO ──
    logo_path = "assets/logo/LOGO_SANTA.png"
    if os.path.exists(logo_path):
        img_logo = Image(logo_path, width=40, height=40)
    else:
        img_logo = Paragraph("⚜", sec_title)

    brand_col = [
        Paragraph("Grupo Guías y Scouts Santa Isabel de Hungría", brand_title),
        Spacer(1, 2),
        Paragraph("Distrito Las Rejas · Asociación de Guías y Scouts de Chile", brand_sub)
    ]
    badge_table = Table(
        [[Paragraph("<b>BASES OFICIALES · CAMVER 2027</b>", header_badge)]],
        colWidths=[185]
    )
    badge_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), ACCENT_GREEN),
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ]))

    header_table = Table(
        [[img_logo, brand_col, badge_table]],
        colWidths=[48, page_width - 48 - 185, 185]
    )
    header_table.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('LEFTPADDING', (0,0), (-1,-1), 0),
        ('RIGHTPADDING', (0,0), (-1,-1), 0),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
        ('TOPPADDING', (0,0), (-1,-1), 0),
        ('LINEBELOW', (0,0), (-1,-1), 0.75, BORDER_SUBTLE),
    ]))
    story.append(header_table)
    story.append(Spacer(1, 10))

    # ── HERO BANNER ──
    tag_cell = Table([[Paragraph("<b>CONVOCATORIA ABIERTA</b>", hero_tag)]], colWidths=[124])
    tag_cell.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), ACCENT_GREEN),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 2),
        ('BOTTOMPADDING', (0,0), (-1,-1), 2),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
    ]))

    hero_content = [
        tag_cell,
        Spacer(1, 5),
        Paragraph("DISEÑA LA INSIGNIA OFICIAL CAMVER 2027", hero_title),
        Spacer(1, 3),
        Paragraph("Buscamos el emblema oficial para el Campamento de Verano 2027. Deja volar tu imaginación y sé parte de la historia y memoria visual de nuestro Grupo Scout.", hero_sub)
    ]
    hero_table = Table([[hero_content]], colWidths=[page_width])
    hero_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), CARD_DARK),
        ('BOX', (0,0), (-1,-1), 0.75, BORDER_SUBTLE),
        ('TOPPADDING', (0,0), (-1,-1), 10),
        ('BOTTOMPADDING', (0,0), (-1,-1), 10),
        ('LEFTPADDING', (0,0), (-1,-1), 14),
        ('RIGHTPADDING', (0,0), (-1,-1), 14),
    ]))
    story.append(hero_table)
    story.append(Spacer(1, 11))

    # ── FUNCIÓN HELPER DE SECCIONES ──
    def make_section_header(num, title):
        num_cell = Table([[Paragraph(f"<b>{num}</b>", sec_num)]], colWidths=[26])
        num_cell.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), CARD_SUBTLE),
            ('BOX', (0,0), (-1,-1), 0.75, BORDER_SUBTLE),
            ('ALIGN', (0,0), (-1,-1), 'CENTER'),
            ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
            ('TOPPADDING', (0,0), (-1,-1), 2.5),
            ('BOTTOMPADDING', (0,0), (-1,-1), 2.5),
            ('LEFTPADDING', (0,0), (-1,-1), 0),
            ('RIGHTPADDING', (0,0), (-1,-1), 0),
        ]))
        h_table = Table([[num_cell, Paragraph(title, sec_title)]], colWidths=[32, page_width - 32])
        h_table.setStyle(TableStyle([
            ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
            ('LEFTPADDING', (0,0), (-1,-1), 0),
            ('BOTTOMPADDING', (0,0), (-1,-1), 4),
            ('TOPPADDING', (0,0), (-1,-1), 0),
        ]))
        return h_table

    # ── 1. OBJETIVO ──
    story.append(make_section_header("01", "Objetivo y Convocatoria"))
    p1 = Paragraph("El <b>Grupo Guías y Scouts Santa Isabel de Hungría</b> convoca a todos sus beneficiarios a participar en el proceso de creación y elección de la <b>Insignia Oficial del Campamento de Verano 2027 (CAMVER 2027)</b>. Buscamos una propuesta visual que represente la identidad, historia y valores de nuestro grupo, inspirada en la vida al aire libre, el espíritu scout y el lema de campamento. La insignia ganadora será confeccionada y bordada como el parche conmemorativo oficial para todos los participantes.", body_text)
    t_obj = Table([[p1]], colWidths=[page_width])
    t_obj.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), CARD_DARK),
        ('BOX', (0,0), (-1,-1), 0.75, BORDER_SUBTLE),
        ('TOPPADDING', (0,0), (-1,-1), 8),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
        ('LEFTPADDING', (0,0), (-1,-1), 12),
        ('RIGHTPADDING', (0,0), (-1,-1), 12),
    ]))
    story.append(t_obj)
    story.append(Spacer(1, 10))

    # ── 2. PARTICIPANTES ──
    story.append(make_section_header("02", "Participantes"))
    p2 = Paragraph("La convocatoria está abierta exclusivamente para <b>beneficiarios activos</b> de las ramas del Grupo: <b>Golondrinas, Manada, Compañía, Tropa, Avanzada y Clan</b>. Las propuestas deben ser presentadas en <b>modalidad individual</b>.", body_text)
    t_part = Table([[p2]], colWidths=[page_width])
    t_part.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), CARD_DARK),
        ('BOX', (0,0), (-1,-1), 0.75, BORDER_SUBTLE),
        ('TOPPADDING', (0,0), (-1,-1), 8),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
        ('LEFTPADDING', (0,0), (-1,-1), 12),
        ('RIGHTPADDING', (0,0), (-1,-1), 12),
    ]))
    story.append(t_part)
    story.append(Spacer(1, 10))

    # ── 3. CATEGORÍAS ──
    story.append(make_section_header("03", "Categorías de Participación"))
    c_w = (page_width - 12) / 3

    badge_innato = ParagraphStyle('BInnato', fontName='Helvetica-Bold', fontSize=6.5, leading=8, textColor=GOLD)
    badge_digital = ParagraphStyle('BDigital', fontName='Helvetica-Bold', fontSize=6.5, leading=8, textColor=BLUE)
    badge_ia = ParagraphStyle('BIA', fontName='Helvetica-Bold', fontSize=6.5, leading=8, textColor=ACCENT_GREEN)

    col1 = [
        Paragraph("<b>TÉCNICA TRADICIONAL</b>", badge_innato),
        Spacer(1, 3),
        Paragraph("<b>Talento Innato</b>", ParagraphStyle('H4_1', fontName='Helvetica-Bold', fontSize=9, leading=11, textColor=TEXT_LIGHT)),
        Spacer(1, 2),
        Paragraph("A mano alzada: lápices, grafito, plumones, témpera o acuarela sobre papel.", body_muted)
    ]
    col2 = [
        Paragraph("<b>SOFTWARE & VECTOR</b>", badge_digital),
        Spacer(1, 3),
        Paragraph("<b>Talento Digital</b>", ParagraphStyle('H4_2', fontName='Helvetica-Bold', fontSize=9, leading=11, textColor=TEXT_LIGHT)),
        Spacer(1, 2),
        Paragraph("Herramientas digitales: Illustrator, Photoshop, Procreate, Canva, etc.", body_muted)
    ]
    col3 = [
        Paragraph("<b>ASISTENCIA IA</b>", badge_ia),
        Spacer(1, 3),
        Paragraph("<b>Talento IA</b>", ParagraphStyle('H4_3', fontName='Helvetica-Bold', fontSize=9, leading=11, textColor=TEXT_LIGHT)),
        Spacer(1, 2),
        Paragraph("Diseños asistidos por IA: Gemini, ChatGPT, Claude, Midjourney, etc.", body_muted)
    ]

    t_cats = Table([[col1, col2, col3]], colWidths=[c_w, c_w, c_w])
    t_cats.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), CARD_DARK),
        ('BOX', (0,0), (-1,-1), 0.75, BORDER_SUBTLE),
        ('INNERGRID', (0,0), (-1,-1), 0.75, BORDER_SUBTLE),
        ('TOPPADDING', (0,0), (-1,-1), 8),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
        ('RIGHTPADDING', (0,0), (-1,-1), 10),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ]))
    story.append(t_cats)
    story.append(Spacer(1, 10))

    # ── 4. ESPECIFICACIONES TÉCNICAS ──
    story.append(make_section_header("04", "Especificaciones Técnicas y de Diseño"))
    half_w = (page_width - 8) / 2

    s1 = [Paragraph("<font color='#B4F556'>◆</font> <b>Máximo 5 Colores Sólidos</b>", body_text), Paragraph("Para evitar saturación textil y asegurar un bordado o impresión perfectamente legible.", body_muted)]
    s2 = [Paragraph("<font color='#B4F556'>◆</font> <b>Forma y Silueta Libre</b>", body_text), Paragraph("Circular, escudo, ovalada o irregular. Se sugiere incluir un ribete o borde perimetral.", body_muted)]
    s3 = [Paragraph("<font color='#B4F556'>◆</font> <b>Dimensión Real: ~8 cm</b>", body_text), Paragraph("El parche terminado medirá aprox. 8 cm. Evitar líneas ultra finas o micro-detalles.", body_muted)]
    s4 = [Paragraph("<font color='#B4F556'>◆</font> <b>Textos y Temática Sugerida</b>", body_text), Paragraph("Incluir 'CAMVER 2027', 'Santa Isabel de Hungría' (o siglas) y/o el lema de campamento.", body_muted)]

    t_specs = Table([[s1, s2], [s3, s4]], colWidths=[half_w, half_w])
    t_specs.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), CARD_DARK),
        ('BOX', (0,0), (-1,-1), 0.75, BORDER_SUBTLE),
        ('INNERGRID', (0,0), (-1,-1), 0.75, BORDER_SUBTLE),
        ('TOPPADDING', (0,0), (-1,-1), 7),
        ('BOTTOMPADDING', (0,0), (-1,-1), 7),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
        ('RIGHTPADDING', (0,0), (-1,-1), 10),
    ]))
    story.append(t_specs)

    # ── SALTO DE PÁGINA ──
    story.append(PageBreak())

    # ── PÁGINA 2 ──
    p2_header = Table([[
        Image(logo_path, width=24, height=24) if os.path.exists(logo_path) else Paragraph("⚜", sec_title),
        Paragraph("<b>Grupo Guías y Scouts Santa Isabel de Hungría</b> · Bases Concurso Insignia CAMVER 2027", brand_sub)
    ]], colWidths=[32, page_width - 32])
    p2_header.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('LEFTPADDING', (0,0), (-1,-1), 0),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('LINEBELOW', (0,0), (-1,-1), 0.75, BORDER_SUBTLE),
    ]))
    story.append(p2_header)
    story.append(Spacer(1, 12))

    # ── 5. FORMATO DE ENTREGA ──
    story.append(make_section_header("05", "Formato de Entrega"))
    f1 = [Paragraph("<b>Archivos Digitales (Digital e IA):</b>", body_text), Paragraph("Subir archivo en formato <b>PNG, JPG o PDF</b> en alta resolución (mínimo 300 DPI).", body_muted)]
    f2 = [Paragraph("<b>Diseños a Mano (Talento Innato):</b>", body_text), Paragraph("Fotografía nítida o escaneo, tomada de frente con excelente luz natural, fondo blanco y sin sombras.", body_muted)]
    t_form = Table([[f1, f2]], colWidths=[half_w, half_w])
    t_form.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), CARD_DARK),
        ('BOX', (0,0), (-1,-1), 0.75, BORDER_SUBTLE),
        ('INNERGRID', (0,0), (-1,-1), 0.75, BORDER_SUBTLE),
        ('TOPPADDING', (0,0), (-1,-1), 8),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
        ('RIGHTPADDING', (0,0), (-1,-1), 10),
    ]))
    story.append(t_form)
    story.append(Spacer(1, 12))

    # ── 6. PLAZOS Y FECHAS CLAVE ──
    story.append(make_section_header("06", "Plazos y Fechas Clave"))
    t_col_w = page_width / 4
    date_style = ParagraphStyle('DDate', fontName='Helvetica-Bold', fontSize=10.5, leading=13, textColor=ACCENT_GREEN, alignment=1)
    lbl_style = ParagraphStyle('DLbl', fontName='Helvetica', fontSize=7.5, leading=9, textColor=TEXT_MUTED, alignment=1)

    t_dates = Table([
        [
            [Paragraph("07 NOV", date_style), Spacer(1, 2), Paragraph("Apertura", lbl_style)],
            [Paragraph("18 DIC", date_style), Spacer(1, 2), Paragraph("Cierre de Envíos", lbl_style)],
            [Paragraph("ONLINE", date_style), Spacer(1, 2), Paragraph("Votación Web", lbl_style)],
            [Paragraph("19 DIC", date_style), Spacer(1, 2), Paragraph("Navidad Scout", lbl_style)]
        ]
    ], colWidths=[t_col_w, t_col_w, t_col_w, t_col_w])
    t_dates.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), CARD_DARK),
        ('BOX', (0,0), (-1,-1), 0.75, BORDER_SUBTLE),
        ('INNERGRID', (0,0), (-1,-1), 0.75, BORDER_SUBTLE),
        ('BACKGROUND', (1,0), (1,0), CARD_SUBTLE),
        ('BACKGROUND', (3,0), (3,0), CARD_SUBTLE),
        ('TOPPADDING', (0,0), (-1,-1), 8),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(t_dates)
    story.append(Spacer(1, 12))

    # ── 7. CANALES DE ENVÍO ──
    story.append(make_section_header("07", "Canales de Envío y Soporte"))
    c_p1 = Paragraph("<b>1. Plataforma Web Oficial:</b> A través del formulario web oficial del concurso ingresando correo electrónico, nombre completo, unidad y categoría.", body_text)
    c_p2 = Paragraph("<b>2. Entrega Física o Directa:</b> Vía correo electrónico o entrega física del dibujo a los Dirigentes o Guiadoras de tu respectiva Rama.", body_text)
    c_p3 = Paragraph("<b>3. Soporte y Canales Oficiales:</b> Instagram oficial (<b><font color='#B4F556'>@gruposcout_staisabeldehungria</font></b>) y Canal oficial de WhatsApp del Grupo.", body_text)
    t_canales = Table([[c_p1], [c_p2], [c_p3]], colWidths=[page_width])
    t_canales.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), CARD_DARK),
        ('BOX', (0,0), (-1,-1), 0.75, BORDER_SUBTLE),
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('LEFTPADDING', (0,0), (-1,-1), 12),
        ('RIGHTPADDING', (0,0), (-1,-1), 12),
        ('INNERGRID', (0,0), (-1,-1), 0.5, BORDER_SUBTLE),
    ]))
    story.append(t_canales)
    story.append(Spacer(1, 12))

    # ── 8. EVALUACIÓN Y PREMIOS ──
    story.append(make_section_header("08", "Evaluación y Premios Económicos"))
    monto_style = ParagraphStyle('Monto', fontName='Helvetica-Bold', fontSize=13, leading=15, textColor=ACCENT_GREEN, alignment=1)
    prem_lbl = ParagraphStyle('PLbl', fontName='Helvetica-Bold', fontSize=7.5, leading=10, textColor=TEXT_LIGHT, alignment=1)

    t_premios = Table([
        [
            [Paragraph("$30.000 CLP", monto_style), Spacer(1, 2), Paragraph("Ganador Talento Innato<br/>(Mano Alzada)", prem_lbl)],
            [Paragraph("$20.000 CLP", monto_style), Spacer(1, 2), Paragraph("Ganador Talento Digital<br/>(Software / Diseño)", prem_lbl)],
            [Paragraph("$10.000 CLP", monto_style), Spacer(1, 2), Paragraph("Ganador Talento IA<br/>(Inteligencia Artificial)", prem_lbl)],
        ]
    ], colWidths=[c_w, c_w, c_w])
    t_premios.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), CARD_DARK),
        ('BOX', (0,0), (-1,-1), 0.75, BORDER_LIME),
        ('INNERGRID', (0,0), (-1,-1), 0.75, BORDER_SUBTLE),
        ('TOPPADDING', (0,0), (-1,-1), 8),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
    ]))

    bonus_txt = [
        Paragraph("<b>Gran Premio Final Absoluto (Votación en Vivo):</b>", ParagraphStyle('GPTitle', fontName='Helvetica-Bold', fontSize=8.5, leading=11, textColor=ACCENT_GREEN)),
        Paragraph("Durante la Navidad Scout, el grupo elegirá en vivo y en formato digital el diseño ganador absoluto entre los 3 finalistas.", body_muted)
    ]
    bonus_val = Paragraph("<b>+$10.000 CLP</b><br/><font size=6.5 color='#9E9E9E'>ADICIONALES</font>", ParagraphStyle('GPVal', fontName='Helvetica-Bold', fontSize=10, leading=12, textColor=ACCENT_GREEN, alignment=2))
    
    t_bonus = Table([[bonus_txt, bonus_val]], colWidths=[page_width - 110, 110])
    t_bonus.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), CARD_SUBTLE),
        ('BOX', (0,0), (-1,-1), 0.75, BORDER_LIME),
        ('TOPPADDING', (0,0), (-1,-1), 7),
        ('BOTTOMPADDING', (0,0), (-1,-1), 7),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
        ('RIGHTPADDING', (0,0), (-1,-1), 10),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
    ]))

    story.append(t_premios)
    story.append(Spacer(1, 5))
    story.append(t_bonus)
    story.append(Spacer(1, 12))

    # ── 9. USO DE LOS FONDOS ──
    story.append(make_section_header("09", "Destino y Uso de los Fondos Entregados"))
    p_fondos1 = Paragraph("Los premios monetarios entregados deberán ser destinados a <b>financiar campamentos del grupo</b>, siempre con la previa coordinación y autorización del Consejo de Grupo.", body_text)
    p_fondos2 = Paragraph("Asimismo, los fondos podrán utilizarse en gastos e implementos asociados directamente al Movimiento Guía y Scout, tales como <b>indumentaria oficial, pañolines, insignias o equipamiento</b> para las actividades de unidad.", body_text)
    t_fondos = Table([[p_fondos1], [p_fondos2]], colWidths=[page_width])
    t_fondos.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), CARD_DARK),
        ('BOX', (0,0), (-1,-1), 0.75, BORDER_SUBTLE),
        ('LINELEFT', (0,0), (0,-1), 3, ACCENT_GREEN),
        ('TOPPADDING', (0,0), (-1,-1), 7),
        ('BOTTOMPADDING', (0,0), (-1,-1), 7),
        ('LEFTPADDING', (0,0), (-1,-1), 12),
        ('RIGHTPADDING', (0,0), (-1,-1), 12),
        ('INNERGRID', (0,0), (-1,-1), 0.5, BORDER_SUBTLE),
    ]))
    story.append(t_fondos)

    doc.build(story, onFirstPage=draw_background_and_footer, onLaterPages=draw_background_and_footer)
    print("PDF actualizado exitosamente en:", filename)

if __name__ == "__main__":
    build_pdf()
