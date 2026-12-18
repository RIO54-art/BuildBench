"""
BuildBench PowerPoint Presentation Generator
Creates BuildBench_Project_Presentation.pptx matching the exact website theme.
"""

import os
import sys
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

# Paths
OUTPUT_DIR = r"C:\Users\anupb\.gemini\antigravity\scratch\buildbench"
PPTX_PATH = os.path.join(OUTPUT_DIR, "BuildBench_Project_Presentation.pptx")
SCREENSHOTS_DIR = r"C:\Users\anupb\.gemini\antigravity\brain\f7919504-72a6-472e-a0ba-4ce401eec55a"

# Theme Colors (from tailwind.config.ts and globals.css)
COLOR_BG_PAGE = RGBColor(0xF8, 0xFA, 0xF7)       # #f8faf7 Paper light
COLOR_CARD_BG = RGBColor(0xFF, 0xFF, 0xFF)       # #ffffff Card pure white
COLOR_DARK_CARD = RGBColor(0x12, 0x17, 0x11)     # #121711 Paper dark / dark panel
COLOR_INK_PURE = RGBColor(0x0A, 0x0C, 0x0A)      # #0a0c0a Ink pure
COLOR_INK_MUTED = RGBColor(0x6B, 0x72, 0x80)     # #6b7280 Muted gray
COLOR_LIME_ACID = RGBColor(0xCC, 0xFF, 0x00)     # #ccff00 Signature Acid Lime
COLOR_LIME_BORDER = RGBColor(0x84, 0xCC, 0x16)   # #84cc16 Lime border
COLOR_BORDER_DARK = RGBColor(0x18, 0x18, 0x1B)   # #18181b Brutal border
COLOR_BORDER_LIGHT = RGBColor(0xE5, 0xE7, 0xEB)  # #e5e7eb Light border
COLOR_ALERT_RED = RGBColor(0xEF, 0x44, 0x44)     # #ef4444 Danger red
COLOR_ALERT_AMBER = RGBColor(0xF5, 0x9E, 0x0B)   # #f59e0b Warning amber
COLOR_ALERT_GREEN = RGBColor(0x10, 0xB9, 0x81)   # #10b981 Success green

FONT_HEADING = "Inter"
FONT_BODY = "Inter"
FONT_MONO = "JetBrains Mono"

def create_presentation():
    prs = Presentation()
    prs.slide_width = Inches(13.333)  # 16:9 widescreen
    prs.slide_height = Inches(7.5)
    blank_layout = prs.slide_layouts[6] # Blank slide layout

    def add_base_slide(title_badge="BUILDBENCH", slide_title="", slide_num=1, total_slides=12, dark_mode=False):
        slide = prs.slides.add_slide(blank_layout)
        
        # Background
        bg_shape = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(13.333), Inches(7.5))
        bg_shape.fill.solid()
        bg_shape.fill.fore_color.rgb = COLOR_DARK_CARD if dark_mode else COLOR_BG_PAGE
        bg_shape.line.fill.background()

        # Top decorative brutal accent line
        accent_bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.8), Inches(0.4), Inches(11.733), Inches(0.06))
        accent_bar.fill.solid()
        accent_bar.fill.fore_color.rgb = COLOR_LIME_ACID
        accent_bar.line.fill.background()

        # Top Header Bar
        # Badge Pill
        badge_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.55), Inches(2.2), Inches(0.35))
        tf = badge_box.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
        p = tf.paragraphs[0]
        p.text = f"■  {title_badge.upper()}"
        p.font.name = FONT_MONO
        p.font.size = Pt(10)
        p.font.bold = True
        p.font.color.rgb = COLOR_LIME_ACID if dark_mode else COLOR_INK_PURE

        # Slide Title
        if slide_title:
            title_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.9), Inches(10.5), Inches(0.65))
            tf_t = title_box.text_frame
            tf_t.word_wrap = True
            tf_t.margin_left = tf_t.margin_top = tf_t.margin_right = tf_t.margin_bottom = 0
            p_t = tf_t.paragraphs[0]
            p_t.text = slide_title
            p_t.font.name = FONT_HEADING
            p_t.font.size = Pt(24)
            p_t.font.bold = True
            p_t.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF) if dark_mode else COLOR_INK_PURE

        # Slide Number / Footer
        footer_box = slide.shapes.add_textbox(Inches(11.0), Inches(7.0), Inches(1.5), Inches(0.3))
        tf_f = footer_box.text_frame
        tf_f.margin_left = tf_f.margin_top = tf_f.margin_right = tf_f.margin_bottom = 0
        p_f = tf_f.paragraphs[0]
        p_f.alignment = PP_ALIGN.RIGHT
        p_f.text = f"{slide_num:02d} / {total_slides:02d}"
        p_f.font.name = FONT_MONO
        p_f.font.size = Pt(9)
        p_f.font.bold = True
        p_f.font.color.rgb = COLOR_INK_MUTED

        return slide

    def add_card(slide, left, top, width, height, bg_color=COLOR_CARD_BG, border_color=COLOR_BORDER_DARK, shadow=True):
        if shadow:
            # Brutal shadow: offset rectangle
            s_rect = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, left + Inches(0.04), top + Inches(0.04), width, height)
            s_rect.fill.solid()
            s_rect.fill.fore_color.rgb = COLOR_INK_PURE
            s_rect.line.fill.background()

        card = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, left, top, width, height)
        card.fill.solid()
        card.fill.fore_color.rgb = bg_color
        card.line.color.rgb = border_color
        card.line.width = Pt(1.5)
        return card

    # =========================================================================
    # SLIDE 1: TITLE SLIDE (Dark Neo-Brutalist Theme)
    # =========================================================================
    s1 = prs.slides.add_slide(blank_layout)
    bg1 = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(13.333), Inches(7.5))
    bg1.fill.solid()
    bg1.fill.fore_color.rgb = COLOR_DARK_CARD
    bg1.line.fill.background()

    # Brutal decorative accent box
    accent_box = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(1.0), Inches(1.4), Inches(11.333), Inches(4.7))
    accent_box.fill.solid()
    accent_box.fill.fore_color.rgb = RGBColor(0x19, 0x20, 0x18)
    accent_box.line.color.rgb = COLOR_LIME_ACID
    accent_box.line.width = Pt(2)

    # Title Pill Tag
    tag_box = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(1.5), Inches(1.9), Inches(3.2), Inches(0.42))
    tag_box.fill.solid()
    tag_box.fill.fore_color.rgb = COLOR_LIME_ACID
    tag_box.line.fill.background()
    tf_tag = tag_box.text_frame
    tf_tag.vertical_anchor = MSO_ANCHOR.MIDDLE
    p_tag = tf_tag.paragraphs[0]
    p_tag.alignment = PP_ALIGN.CENTER
    p_tag.text = "⚡ VIRTUAL CIRCUIT LAB v0.1"
    p_tag.font.name = FONT_MONO
    p_tag.font.size = Pt(11)
    p_tag.font.bold = True
    p_tag.font.color.rgb = COLOR_INK_PURE

    # Main Project Title
    t_box = s1.shapes.add_textbox(Inches(1.5), Inches(2.5), Inches(10.0), Inches(1.5))
    tf_t = t_box.text_frame
    tf_t.word_wrap = True
    p_t = tf_t.paragraphs[0]
    p_t.text = "BUILDBENCH"
    p_t.font.name = FONT_HEADING
    p_t.font.size = Pt(56)
    p_t.font.bold = True
    p_t.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)

    # Subtitle
    sub_box = s1.shapes.add_textbox(Inches(1.5), Inches(3.8), Inches(10.0), Inches(0.9))
    tf_sub = sub_box.text_frame
    tf_sub.word_wrap = True
    p_sub = tf_sub.paragraphs[0]
    p_sub.text = "An Interactive 2D & 3D Electronics Learning and Prototyping Platform"
    p_sub.font.name = FONT_HEADING
    p_sub.font.size = Pt(20)
    p_sub.font.color.rgb = RGBColor(0xBB, 0xF4, 0x3C)

    # Tagline
    tagline_box = s1.shapes.add_textbox(Inches(1.5), Inches(4.7), Inches(10.0), Inches(0.6))
    tf_tagline = tagline_box.text_frame
    p_tagline = tf_tagline.paragraphs[0]
    p_tagline.text = '“Build. Connect. Understand.”'
    p_tagline.font.name = FONT_MONO
    p_tagline.font.size = Pt(16)
    p_tagline.font.bold = True
    p_tagline.font.color.rgb = RGBColor(0xCC, 0xFF, 0x00)

    # Footer Metadata
    meta_box = s1.shapes.add_textbox(Inches(1.5), Inches(6.4), Inches(10.0), Inches(0.4))
    tf_meta = meta_box.text_frame
    p_meta = tf_meta.paragraphs[0]
    p_meta.text = "ENGINEERING PROJECT PRESENTATION  |  COLLEGE CURRICULUM & OPEN LAB  |  NEXT.JS & THREE.JS"
    p_meta.font.name = FONT_MONO
    p_meta.font.size = Pt(9)
    p_meta.font.color.rgb = COLOR_INK_MUTED

    s1.notes_slide.notes_text_frame.text = (
        "Welcome to the project presentation for BuildBench. BuildBench is an interactive virtual electronics laboratory "
        "engineered in Next.js and Three.js. It bridges the gap between pure abstract circuit theory and physical hands-on "
        "electronics prototyping by providing an intuitive 2D schematic studio and a high-precision 3D workshop."
    )

    # =========================================================================
    # SLIDE 2: THE PROBLEM (Beginner Electronics Hurdles)
    # =========================================================================
    s2 = add_base_slide(title_badge="CHALLENGES IN ELECTRONICS EDUCATION", slide_title="The Problem: Barriers Facing Electronics Beginners", slide_num=2)
    
    problems = [
        ("01", "PIN CONFUSION & POLARITY", "Beginners struggle with dense physical pinouts (e.g., Arduino Uno 28-pin headers, ICs, transistors). Connecting power to ground or reversing LED cathode/anode causes immediate hardware damage."),
        ("02", "ABSTRACT 2D TO PHYSICAL GAP", "Textbook schematic symbols look nothing like real physical hardware. Moving from theoretical circuit schematics to physical breadboard layouts causes spatial confusion and connection errors."),
        ("03", "HAZARDS & COMPONENT BURNOUT", "Physical breadboard mistakes—such as missing current-limiting resistors, dead shorts, or reverse polarity—permanently destroy expensive boards, creating fear and friction for learners."),
        ("04", "EQUIPMENT & LAB ACCESS", "Access to hardware labs, oscilloscopes, sensors, and microcontrollers is often limited to scheduled lab hours, leaving students without self-paced experimentation tools.")
    ]

    card_w = Inches(5.6)
    card_h = Inches(2.2)
    positions = [
        (Inches(0.8), Inches(1.8)),
        (Inches(6.8), Inches(1.8)),
        (Inches(0.8), Inches(4.3)),
        (Inches(6.8), Inches(4.3)),
    ]

    for (num, title, desc), (c_left, c_top) in zip(problems, positions):
        add_card(s2, c_left, c_top, card_w, card_h)
        # Content box
        tbox = s2.shapes.add_textbox(c_left + Inches(0.25), c_top + Inches(0.2), card_w - Inches(0.5), card_h - Inches(0.4))
        tf = tbox.text_frame
        tf.word_wrap = True
        
        p1 = tf.paragraphs[0]
        p1.text = f"{num}  {title}"
        p1.font.name = FONT_MONO
        p1.font.size = Pt(13)
        p1.font.bold = True
        p1.font.color.rgb = COLOR_ALERT_RED

        p2 = tf.add_paragraph()
        p2.text = desc
        p2.font.name = FONT_BODY
        p2.font.size = Pt(11)
        p2.font.color.rgb = COLOR_INK_PURE
        p2.space_before = Pt(8)

    s2.notes_slide.notes_text_frame.text = (
        "Every beginner in electrical engineering encounters the same core barriers. Schematic diagrams in textbooks "
        "look drastically different from real physical breakout boards. When students wire physical breadboards, "
        "pin confusion frequently causes destroyed hardware from power shorts. Furthermore, physical lab access is restricted."
    )

    # =========================================================================
    # SLIDE 3: OUR SOLUTION (BuildBench Concept & Mission)
    # =========================================================================
    s3 = add_base_slide(title_badge="THE BUILDBENCH PLATFORM", slide_title="Our Solution: Virtual Electronics Prototyping Laboratory", slide_num=3)

    # Left Column: Overview card
    left_w = Inches(6.0)
    add_card(s3, Inches(0.8), Inches(1.8), left_w, Inches(4.7))
    tbox = s3.shapes.add_textbox(Inches(1.1), Inches(2.0), left_w - Inches(0.6), Inches(4.3))
    tf = tbox.text_frame
    tf.word_wrap = True

    p = tf.paragraphs[0]
    p.text = "WHAT IS BUILDBENCH?"
    p.font.name = FONT_MONO
    p.font.size = Pt(14)
    p.font.bold = True
    p.font.color.rgb = COLOR_INK_PURE

    p2 = tf.add_paragraph()
    p2.text = (
        "BuildBench is a virtual electronics laboratory where users explore, construct, and understand "
        "electronic circuits through unified interactive 2D and 3D environments.\n\n"
        "Rather than risking physical component burnout, students can inspect exact pinouts, drag jumper "
        "wires between components, inspect live electrical validity warnings, and transition seamlessly between "
        "abstract 2D schematics and physical 3D setups."
    )
    p2.font.name = FONT_BODY
    p2.font.size = Pt(12)
    p2.font.color.rgb = COLOR_INK_PURE
    p2.space_before = Pt(10)

    p3 = tf.add_paragraph()
    p3.text = "TARGET USERS & AUDIENCE"
    p3.font.name = FONT_MONO
    p3.font.size = Pt(13)
    p3.font.bold = True
    p3.font.color.rgb = COLOR_INK_PURE
    p3.space_before = Pt(14)

    p4 = tf.add_paragraph()
    p4.text = "• Undergraduate Engineering Students (ECE, CS, Robotics)\n• STEM Educators & Lab Instructors\n• Electronics Hobbyists & Arduino Makers"
    p4.font.name = FONT_BODY
    p4.font.size = Pt(11)
    p4.font.color.rgb = COLOR_INK_PURE
    p4.space_before = Pt(6)

    # Right Column: 3 Pillars
    pillars = [
        ("INTERACTIVE 2D STUDIO", "Crisp planar canvas with component placement, connection netlists, and circuit validation rules."),
        ("SPATIAL 3D WORKSHOP", "True 3D Three.js environment with component models, physical pin hitboxes, raycast selection, and 3D jumper wiring."),
        ("SHARED CANONICAL DATA", "Unified circuit architecture ensuring 100% component and wire count parity between 2D and 3D representations.")
    ]
    r_top = Inches(1.8)
    for title, desc in pillars:
        add_card(s3, Inches(7.1), r_top, Inches(5.4), Inches(1.4))
        pbox = s3.shapes.add_textbox(Inches(7.3), r_top + Inches(0.15), Inches(5.0), Inches(1.1))
        ptf = pbox.text_frame
        ptf.word_wrap = True
        
        pp1 = ptf.paragraphs[0]
        pp1.text = f"■  {title}"
        pp1.font.name = FONT_MONO
        pp1.font.size = Pt(11)
        pp1.font.bold = True
        pp1.font.color.rgb = COLOR_INK_PURE

        pp2 = ptf.add_paragraph()
        pp2.text = desc
        pp2.font.name = FONT_BODY
        pp2.font.size = Pt(10)
        pp2.font.color.rgb = COLOR_INK_MUTED
        pp2.space_before = Pt(4)

        r_top += Inches(1.65)

    s3.notes_slide.notes_text_frame.text = (
        "BuildBench is designed as a direct solution to these educational problems. It provides a dual-environment virtual lab: "
        "a 2D Circuit Studio for schematic layout and a 3D Workshop for realistic physical breadboard wiring. "
        "Crucially, both environments share a single canonical electrical circuit definition so components and wires remain 100% consistent."
    )

    # =========================================================================
    # SLIDE 4: WHAT BUILDBENCH CAN DO (Core Capabilities)
    # =========================================================================
    s4 = add_base_slide(title_badge="PLATFORM CAPABILITIES", slide_title="What BuildBench Can Do: Comprehensive Feature Matrix", slide_num=4)

    caps = [
        ("2D CIRCUIT STUDIO", "Schematic layout, component symbol rendering, netlist generation, and interactive connection inspection.", COLOR_LIME_ACID),
        ("INTERACTIVE 3D WORKBENCH", "3D component placement, orbital camera manipulation (isometric, top, front, side), and realistic lighting.", COLOR_CARD_BG),
        ("PHYSICAL PIN DETECTION", "High-precision raycast hitboxes for discrete leads, Arduino header rows, and unmodeled generic breakout pins.", COLOR_CARD_BG),
        ("LIVE JUMPER WIRE DRAWING", "Interactive pointer drag lifecycle with real-time 3D quadratic Bezier curve preview and natural wire sag.", COLOR_CARD_BG),
        ("ELECTRICAL VALIDATION", "Real-time checking for pin compatibility, preventing self-loops, duplicate wires, and dead short circuits.", COLOR_LIME_ACID),
        ("PERSISTENCE & REPRODUCIBILITY", "Project-specific local storage isolation, canonical preset reload, and state immutability guarantees.", COLOR_CARD_BG),
    ]

    grid_w = Inches(3.7)
    grid_h = Inches(2.2)
    grid_pos = [
        (Inches(0.8), Inches(1.8)),
        (Inches(4.8), Inches(1.8)),
        (Inches(8.8), Inches(1.8)),
        (Inches(0.8), Inches(4.3)),
        (Inches(4.8), Inches(4.3)),
        (Inches(8.8), Inches(4.3)),
    ]

    for (title, desc, bg_c), (gx, gy) in zip(caps, grid_pos):
        add_card(s4, gx, gy, grid_w, grid_h, bg_color=bg_c)
        cbox = s4.shapes.add_textbox(gx + Inches(0.2), gy + Inches(0.2), grid_w - Inches(0.4), grid_h - Inches(0.4))
        ctf = cbox.text_frame
        ctf.word_wrap = True
        
        cp1 = ctf.paragraphs[0]
        cp1.text = title
        cp1.font.name = FONT_MONO
        cp1.font.size = Pt(11)
        cp1.font.bold = True
        cp1.font.color.rgb = COLOR_INK_PURE

        cp2 = ctf.add_paragraph()
        cp2.text = desc
        cp2.font.name = FONT_BODY
        cp2.font.size = Pt(10)
        cp2.font.color.rgb = COLOR_INK_PURE if bg_c == COLOR_LIME_ACID else COLOR_INK_MUTED
        cp2.space_before = Pt(8)

    s4.notes_slide.notes_text_frame.text = (
        "Here is the high-level capability matrix of BuildBench. The platform encompasses both 2D schematic exploration and 3D physical modeling. "
        "It supports high-precision pin hitboxes, live 3D wire dragging, real-time electrical rule validation, and deterministic canonical project state."
    )

    # =========================================================================
    # SLIDE 5: 2D CIRCUIT STUDIO
    # =========================================================================
    s5 = add_base_slide(title_badge="MODULE FOCUS: 2D ENVIRONMENT", slide_title="2D Circuit Studio: Schematic & Connectivity Engine", slide_num=5)

    # Left: Explanation
    add_card(s5, Inches(0.8), Inches(1.8), Inches(5.6), Inches(4.7))
    tbox = s5.shapes.add_textbox(Inches(1.05), Inches(2.0), Inches(5.1), Inches(4.3))
    tf = tbox.text_frame
    tf.word_wrap = True

    p = tf.paragraphs[0]
    p.text = "PURPOSE & ARCHITECTURE"
    p.font.name = FONT_MONO
    p.font.size = Pt(12)
    p.font.bold = True
    p.font.color.rgb = COLOR_INK_PURE

    p2 = tf.add_paragraph()
    p2.text = (
        "The 2D Circuit Studio provides a clean, grid-based schematic view of electronic circuits. "
        "It is engineered in app/circuit-studio/page.tsx and powered by lib/circuitEngine.ts.\n\n"
        "Key capabilities:\n"
        "• Component Symbol Placement: Renders standardized symbols for passives, microcontrollers, and actuators.\n"
        "• Netlist Generation: Formulates canonical electrical nets connecting pins to shared nodes.\n"
        "• Rule-Based Validation: Evaluates basic electrical sanity (missing ground reference, unconnected pins, component bounds).\n"
        "• Preset Switching: Dynamically loads canonical circuits (Water Level, Smart Irrigation, Line Follower)."
    )
    p2.font.name = FONT_BODY
    p2.font.size = Pt(11)
    p2.font.color.rgb = COLOR_INK_PURE
    p2.space_before = Pt(8)

    # Right: Screenshot card
    add_card(s5, Inches(6.8), Inches(1.8), Inches(5.7), Inches(4.7))
    img_path = os.path.join(SCREENSHOTS_DIR, "circuit_studio_verified.png")
    if os.path.exists(img_path):
        s5.shapes.add_picture(img_path, Inches(6.9), Inches(1.9), Inches(5.5), Inches(4.1))
    else:
        # Fallback text
        fb = s5.shapes.add_textbox(Inches(7.2), Inches(3.5), Inches(5.0), Inches(1.0))
        fb.text_frame.paragraphs[0].text = "[2D Circuit Studio Interface Screenshot]"

    # Caption box
    cap_box = s5.shapes.add_textbox(Inches(6.8), Inches(6.1), Inches(5.7), Inches(0.35))
    tf_cap = cap_box.text_frame
    tf_cap.margin_left = tf_cap.margin_top = 0
    p_cap = tf_cap.paragraphs[0]
    p_cap.text = "FIG 5.1: 2D Circuit Studio with live component palette and netlist overlay."
    p_cap.font.name = FONT_MONO
    p_cap.font.size = Pt(8)
    p_cap.font.color.rgb = COLOR_INK_MUTED

    s5.notes_slide.notes_text_frame.text = (
        "The 2D Circuit Studio serves as the theoretical and schematic foundation of BuildBench. "
        "It visualizes circuit diagrams, formal electrical nets, and connectivity graphs. "
        "All canonical projects can be loaded here with full pin-to-pin netlist traceability."
    )

    # =========================================================================
    # SLIDE 6: INTERACTIVE 3D WORKSHOP
    # =========================================================================
    s6 = add_base_slide(title_badge="MODULE FOCUS: 3D ENVIRONMENT", slide_title="Interactive 3D Workshop: Spatial Assembly & Pin-to-Pin Wiring", slide_num=6)

    # Left: Explanation
    add_card(s6, Inches(0.8), Inches(1.8), Inches(5.6), Inches(4.7))
    tbox = s6.shapes.add_textbox(Inches(1.05), Inches(2.0), Inches(5.1), Inches(4.3))
    tf = tbox.text_frame
    tf.word_wrap = True

    p = tf.paragraphs[0]
    p.text = "3D HARDWARE INTERACTION WORKFLOW"
    p.font.name = FONT_MONO
    p.font.size = Pt(12)
    p.font.bold = True
    p.font.color.rgb = COLOR_INK_PURE

    steps_text = (
        "1. 3D Component Models: Realistic physical meshes for Arduino Uno, ultrasonic sensors, servos, LEDs, resistors, and breadboards.\n"
        "2. Precision Pin Hitboxes: Dedicated invisible raycast target spheres with nearest-pin resolution to disambiguate tight Arduino headers.\n"
        "3. Hover Highlighting: Hovering over any pin displays an animated torus highlight and a detailed metadata tooltip.\n"
        "4. Pointer Drag Lifecycle: Clicking a pin locks camera orbit and initiates a live quadratic Bezier jumper wire preview.\n"
        "5. Target-Pin Snapping: Snaps wire preview endpoint to valid target pins (green highlight) or rejects invalid targets (red highlight).\n"
        "6. Wire Commit: Releasing commits a user-created wire with calculated sag height and updates the live netlist."
    )
    p2 = tf.add_paragraph()
    p2.text = steps_text
    p2.font.name = FONT_BODY
    p2.font.size = Pt(10.5)
    p2.font.color.rgb = COLOR_INK_PURE
    p2.space_before = Pt(8)

    # Right: Screenshot card
    add_card(s6, Inches(6.8), Inches(1.8), Inches(5.7), Inches(4.7))
    img_3d = os.path.join(SCREENSHOTS_DIR, "stage3c4b_1_arduino_pin_hover.png")
    if not os.path.exists(img_3d):
        img_3d = os.path.join(SCREENSHOTS_DIR, "workshop_3d_webgl.png")
    if os.path.exists(img_3d):
        s6.shapes.add_picture(img_3d, Inches(6.9), Inches(1.9), Inches(5.5), Inches(4.1))

    cap_box = s6.shapes.add_textbox(Inches(6.8), Inches(6.1), Inches(5.7), Inches(0.35))
    tf_cap = cap_box.text_frame
    tf_cap.margin_left = tf_cap.margin_top = 0
    p_cap = tf_cap.paragraphs[0]
    p_cap.text = "FIG 6.1: 3D Workshop with raycast pin detection, live hover feedback, and Arduino header."
    p_cap.font.name = FONT_MONO
    p_cap.font.size = Pt(8)
    p_cap.font.color.rgb = COLOR_INK_MUTED

    s6.notes_slide.notes_text_frame.text = (
        "The 3D Workshop is where students interact with realistic 3D components. We implemented dedicated hitboxes for physical pins "
        "with nearest-ray resolving to handle tight Arduino header pitches. Users can drag live 3D wires, see endpoints snap, and commit persistent connections."
    )

    # =========================================================================
    # SLIDE 7: PROJECTS AND EXAMPLES (Canonical Projects)
    # =========================================================================
    s7 = add_base_slide(title_badge="CURRICULUM EXAMPLES", slide_title="Canonical Projects: Verified Reference Circuits", slide_num=7)

    projects = [
        ("PROJECT 01", "WATER LEVEL CONTROLLER", "6 Components  |  14 Wires",
         "Demonstrates liquid level sensing using an ultrasonic distance sensor, threshold processing on Arduino Uno, and driving an educational isolated pump via a 5V relay module with status LED indicators.",
         "audit_3d_isometric.png"),
        ("PROJECT 02", "SMART IRRIGATION SYSTEM", "7 Components  |  15 Wires",
         "Demonstrates agricultural automation with soil moisture probe, 1N4007 flyback protection diode, 12V solenoid water valve, servo gate mechanism, and low-power microcontroller logic.",
         "s2_smart_irrigation.png"),
        ("PROJECT 03", "LINE FOLLOWER ROBOT", "6 Components  |  22 Wires",
         "Demonstrates dual-channel analog TCRT5000 IR reflectance sensors, L298N H-Bridge dual DC motor driver, optoisolated signal lines, and independent motor battery power rails.",
         "s3_line_follower.png"),
    ]

    col_w = Inches(3.7)
    left_positions = [Inches(0.8), Inches(4.8), Inches(8.8)]

    for (p_tag, p_name, p_counts, p_desc, img_name), px in zip(projects, left_positions):
        add_card(s7, px, Inches(1.8), col_w, Inches(4.7))
        
        # Text Header
        pbox = s7.shapes.add_textbox(px + Inches(0.2), Inches(1.95), col_w - Inches(0.4), Inches(2.2))
        ptf = pbox.text_frame
        ptf.word_wrap = True
        
        pp1 = ptf.paragraphs[0]
        pp1.text = p_tag
        pp1.font.name = FONT_MONO
        pp1.font.size = Pt(10)
        pp1.font.bold = True
        pp1.font.color.rgb = COLOR_LIME_BORDER

        pp2 = ptf.add_paragraph()
        pp2.text = p_name
        pp2.font.name = FONT_HEADING
        pp2.font.size = Pt(12)
        pp2.font.bold = True
        pp2.font.color.rgb = COLOR_INK_PURE
        pp2.space_before = Pt(2)

        pp3 = ptf.add_paragraph()
        pp3.text = p_counts
        pp3.font.name = FONT_MONO
        pp3.font.size = Pt(9)
        pp3.font.bold = True
        pp3.font.color.rgb = COLOR_INK_MUTED
        pp3.space_before = Pt(2)

        pp4 = ptf.add_paragraph()
        pp4.text = p_desc
        pp4.font.name = FONT_BODY
        pp4.font.size = Pt(9.5)
        pp4.font.color.rgb = COLOR_INK_PURE
        pp4.space_before = Pt(6)

        # Thumbnail image
        img_p = os.path.join(SCREENSHOTS_DIR, img_name)
        if os.path.exists(img_p):
            s7.shapes.add_picture(img_p, px + Inches(0.2), Inches(4.3), col_w - Inches(0.4), Inches(2.0))

    s7.notes_slide.notes_text_frame.text = (
        "BuildBench includes three verified reference circuits that serve as our canonical benchmarks. "
        "Water Level Controller has 6 components and 14 wires; Smart Irrigation has 7 components and 15 wires; "
        "Line Follower Robot has 6 components and 22 wires. These project counts remain perfectly reconciled across adapters."
    )

    # =========================================================================
    # SLIDE 8: TECHNICAL ARCHITECTURE & DEVELOPMENT
    # =========================================================================
    s8 = add_base_slide(title_badge="SYSTEM ARCHITECTURE", slide_title="Technical Architecture: Shared Canonical Engine & Adapters", slide_num=8)

    # Architecture diagram blocks
    blocks = [
        ("1. CANONICAL SOURCE OF TRUTH", "lib/projectCircuits.ts", "Centralized, declarative electronic circuit specifications containing hardware ratings, component pin definitions, electrical nets, and safety warnings.", Inches(1.8)),
        ("2. BIPARTITE ADAPTER LAYER", "lib/adapters/circuit2dAdapter.ts  &  circuit3dAdapter.ts", "Bi-directional mapping engines translating canonical circuit models into 2D schematic nodes and 3D spatial coordinate meshes with zero data loss.", Inches(3.2)),
        ("3. INTERACTIVE PRESENTATION RUNTIMES", "app/circuit-studio/page.tsx (2D)  &  app/workshop-3d/page.tsx (3D)", "React/Next.js client runtimes managing Three.js canvas rendering, raycasting, OrbitControls, wire preview Bezier curves, and local storage persistence.", Inches(4.6)),
    ]

    for title, file_ref, desc, top_y in blocks:
        add_card(s8, Inches(0.8), top_y, Inches(11.733), Inches(1.2))
        tbox = s8.shapes.add_textbox(Inches(1.0), top_y + Inches(0.12), Inches(11.3), Inches(0.95))
        tf = tbox.text_frame
        tf.word_wrap = True

        p1 = tf.paragraphs[0]
        p1.text = title
        p1.font.name = FONT_MONO
        p1.font.size = Pt(11)
        p1.font.bold = True
        p1.font.color.rgb = COLOR_INK_PURE

        p2 = tf.add_paragraph()
        p2.text = f"FILE: {file_ref}"
        p2.font.name = FONT_MONO
        p2.font.size = Pt(9.5)
        p2.font.color.rgb = COLOR_LIME_BORDER
        p2.space_before = Pt(2)

        p3 = tf.add_paragraph()
        p3.text = desc
        p3.font.name = FONT_BODY
        p3.font.size = Pt(10)
        p3.font.color.rgb = COLOR_INK_MUTED
        p3.space_before = Pt(4)

    # Tech stack footer badge
    tech_box = s8.shapes.add_textbox(Inches(0.8), Inches(6.1), Inches(11.733), Inches(0.4))
    tf_tech = tech_box.text_frame
    p_tech = tf_tech.paragraphs[0]
    p_tech.text = "CORE STACK: Next.js 14 (App Router)  •  React 18  •  TypeScript (Strict)  •  Three.js (r128+)  •  Tailwind CSS Neo-Brutalist Theme"
    p_tech.font.name = FONT_MONO
    p_tech.font.size = Pt(9.5)
    p_tech.font.bold = True
    p_tech.font.color.rgb = COLOR_INK_PURE

    s8.notes_slide.notes_text_frame.text = (
        "The architecture of BuildBench is built upon a single source of truth: lib/projectCircuits.ts. "
        "Two specialized adapters convert this canonical definition into 2D nodes and 3D spatial meshes. "
        "This ensures that neither visual environment diverges from the electrical netlist."
    )

    # =========================================================================
    # SLIDE 9: WHAT WE HAVE COMPLETED
    # =========================================================================
    s9 = add_base_slide(title_badge="PROJECT MILESTONES", slide_title="Completed Development: What Has Been Built & Audited", slide_num=9)

    left_completed = [
        ("CANONICAL CIRCUIT SPECIFICATIONS", "Complete electrical specifications for 3 canonical projects with hardware ratings, pin definitions, and safety advisories."),
        ("2D CIRCUIT STUDIO", "Fully functional schematic viewer with dynamic netlist inspector, component palette, and ERC validation."),
        ("3D WORKSHOP WITH THREE.JS", "Spatial workbench with realistic 3D component models, multi-angle camera controls, and lighting."),
        ("3D PIN HITBOXES & HOVER FEEDBACK", "Individual pin detection spheres, nearest-ray resolving, and animated torus hover highlighting (Stage 3C.4B verified)."),
    ]

    right_completed = [
        ("POINTER DRAG & LIVE WIRE PREVIEW", "Pointer-down drag lifecycle with OrbitControls locking and dynamic 3D Bezier curve drawing (Stage 3C.4C verified)."),
        ("TARGET-PIN SNAPPING & VALIDATION", "Real-time checking for duplicate wires, self-loops, and power-ground shorts with color-coded target halos (Stage 3C.4D implemented)."),
        ("CONNECTION COMMIT & PERSISTENCE", "Permanent user wire creation with sag calculation, netlist inclusion, and localStorage save/load."),
        ("AUTOMATED TEST SUITE", "23/23 3D adapter tests passing, 26/26 unit tests passing, full TypeScript check clean (0 errors), production build passing."),
    ]

    w_half = Inches(5.6)
    
    # Left column
    y_pos = Inches(1.8)
    for title, desc in left_completed:
        add_card(s9, Inches(0.8), y_pos, w_half, Inches(1.05))
        cbox = s9.shapes.add_textbox(Inches(0.95), y_pos + Inches(0.1), w_half - Inches(0.3), Inches(0.85))
        tf = cbox.text_frame
        tf.word_wrap = True
        p1 = tf.paragraphs[0]
        p1.text = f"✔  {title}"
        p1.font.name = FONT_MONO
        p1.font.size = Pt(10)
        p1.font.bold = True
        p1.font.color.rgb = COLOR_ALERT_GREEN
        p2 = tf.add_paragraph()
        p2.text = desc
        p2.font.name = FONT_BODY
        p2.font.size = Pt(9)
        p2.font.color.rgb = COLOR_INK_PURE
        p2.space_before = Pt(2)
        y_pos += Inches(1.2)

    # Right column
    y_pos = Inches(1.8)
    for title, desc in right_completed:
        add_card(s9, Inches(6.8), y_pos, w_half, Inches(1.05))
        cbox = s9.shapes.add_textbox(Inches(6.95), y_pos + Inches(0.1), w_half - Inches(0.3), Inches(0.85))
        tf = cbox.text_frame
        tf.word_wrap = True
        p1 = tf.paragraphs[0]
        p1.text = f"✔  {title}"
        p1.font.name = FONT_MONO
        p1.font.size = Pt(10)
        p1.font.bold = True
        p1.font.color.rgb = COLOR_ALERT_GREEN
        p2 = tf.add_paragraph()
        p2.text = desc
        p2.font.name = FONT_BODY
        p2.font.size = Pt(9)
        p2.font.color.rgb = COLOR_INK_PURE
        p2.space_before = Pt(2)
        y_pos += Inches(1.2)

    # Status note
    note_box = s9.shapes.add_textbox(Inches(0.8), Inches(6.6), Inches(11.6), Inches(0.35))
    tf_n = note_box.text_frame
    p_n = tf_n.paragraphs[0]
    p_n.text = "NOTE ON STAGE 3C.4D: Code implementation is fully complete & verified by unit test suite; final automated browser verification is in progress."
    p_n.font.name = FONT_MONO
    p_n.font.size = Pt(8.5)
    p_n.font.color.rgb = COLOR_ALERT_AMBER

    s9.notes_slide.notes_text_frame.text = (
        "Here is the transparent status of what has been delivered. Stages 3A through 3C.4C are completely verified in both code and browser. "
        "Stage 3C.4D—which implements target-pin snapping, electrical validation rules, and permanent wire commitment—is fully implemented and "
        "passes all unit and build tests, while its headless browser verification script is currently running."
    )

    # =========================================================================
    # SLIDE 10: WHAT WE ARE WORKING ON NEXT (Roadmap)
    # =========================================================================
    s10 = add_base_slide(title_badge="ROADMAP & FUTURE WORK", slide_title="Future Development: Immediate Priorities & Planned Milestones", slide_num=10)

    # Left: Immediate Priorities
    add_card(s10, Inches(0.8), Inches(1.8), Inches(5.6), Inches(4.7))
    tbox_l = s10.shapes.add_textbox(Inches(1.05), Inches(2.0), Inches(5.1), Inches(4.3))
    tf_l = tbox_l.text_frame
    tf_l.word_wrap = True

    pl1 = tf_l.paragraphs[0]
    pl1.text = "IMMEDIATE PRIORITIES (PHASE 3 POLISH)"
    pl1.font.name = FONT_MONO
    pl1.font.size = Pt(12)
    pl1.font.bold = True
    pl1.font.color.rgb = COLOR_ALERT_AMBER

    pl2 = tf_l.add_paragraph()
    pl2.text = (
        "1. Complete Headless Browser CDP Verification:\n"
        "   Finalize automated end-to-end browser tests for pointer drag, snapping, and wire commit across multiple viewports.\n\n"
        "2. Component Movement Synchronization:\n"
        "   Exhaustively verify that moving or rotating any connected component smoothly updates all attached wire endpoints in real-time.\n\n"
        "3. Multi-Wire Pin Capacity Refinement:\n"
        "   Expand pin capacity rules to model physical wire crowding on headers.\n\n"
        "4. Enhanced Error Messages & UI Feedback:\n"
        "   Provide richer explanatory notifications when connections are rejected."
    )
    pl2.font.name = FONT_BODY
    pl2.font.size = Pt(10.5)
    pl2.font.color.rgb = COLOR_INK_PURE
    pl2.space_before = Pt(8)

    # Right: Future Milestones
    add_card(s10, Inches(6.8), Inches(1.8), Inches(5.6), Inches(4.7))
    tbox_r = s10.shapes.add_textbox(Inches(7.05), Inches(2.0), Inches(5.1), Inches(4.3))
    tf_r = tbox_r.text_frame
    tf_r.word_wrap = True

    pr1 = tf_r.paragraphs[0]
    pr1.text = "NEXT DEVELOPMENT STAGES (PHASE 4+)"
    pr1.font.name = FONT_MONO
    pr1.font.size = Pt(12)
    pr1.font.bold = True
    pr1.font.color.rgb = COLOR_INK_PURE

    pr2 = tf_r.add_paragraph()
    pr2.text = (
        "1. Functional Breadboard Topology (Phase 4A):\n"
        "   Full internal terminal strip connectivity (rows 1-30, A-E & F-J) and power rails (+/-) with true physical tie-points.\n\n"
        "2. Numerical Circuit Simulation (Phase 4B):\n"
        "   Integrating an electrical nodal solver (MNA/SPICE) for real voltages, currents, and active component behaviors.\n\n"
        "3. Expanded Component Catalog:\n"
        "   Adding ESP32 microcontrollers, 7400-series logic gates, OLED displays, and analog op-amps.\n\n"
        "4. Guided Interactive Curriculum:\n"
        "   Step-by-step interactive lab tutorials with auto-grading of student wiring."
    )
    pr2.font.name = FONT_BODY
    pr2.font.size = Pt(10.5)
    pr2.font.color.rgb = COLOR_INK_MUTED
    pr2.space_before = Pt(8)

    s10.notes_slide.notes_text_frame.text = (
        "Our roadmap distinguishes immediate priorities from future major architectural milestones. "
        "Immediate tasks focus on finalizing end-to-end browser verification and movement sync. "
        "Future phases will introduce real internal breadboard contact topologies and a numerical SPICE/MNA circuit solver."
    )

    # =========================================================================
    # SLIDE 11: CURRENT LIMITATIONS
    # =========================================================================
    s11 = add_base_slide(title_badge="ENGINEERING INTEGRITY & TRANSPARENCY", slide_title="Current Limitations: Transparent Project Boundaries", slide_num=11)

    limits = [
        ("NO INTERNAL BREADBOARD TOPOLOGY", "The breadboard in the 3D workshop is currently a visual backdrop with rail hitboxes. Internal tie-point columns (5-hole connected strips) are not yet modeled electrically.", COLOR_CARD_BG),
        ("CONNECTIVITY IS NOT SPICE SIMULATION", "Current wire validation evaluates netlist adjacency, pin existence, and dead shorts. It does NOT compute numerical Kirchhoff equations, dynamic AC voltages, or transistor curve models.", COLOR_CARD_BG),
        ("DISCRETE ELECTRICAL RULE CHECKING", "Validation checks prevent direct power-to-ground shorts and duplicate wires, but advanced impedance, pull-up resistor necessity, and timing checks are not yet implemented.", COLOR_CARD_BG),
        ("ACTIVE BROWSER VERIFICATION", "While the codebase compiles cleanly and passes all local unit tests, headless browser verification of Stage 3C.4D is currently undergoing harness debugging on Windows.", COLOR_LIME_ACID),
    ]

    for (title, desc, bg_c), (gx, gy) in zip(limits, grid_pos[:4]):
        add_card(s11, gx, gy, Inches(5.6), Inches(2.2), bg_color=bg_c)
        cbox = s11.shapes.add_textbox(gx + Inches(0.25), gy + Inches(0.2), Inches(5.1), Inches(1.8))
        ctf = cbox.text_frame
        ctf.word_wrap = True
        
        cp1 = ctf.paragraphs[0]
        cp1.text = f"⚠  {title}"
        cp1.font.name = FONT_MONO
        cp1.font.size = Pt(11)
        cp1.font.bold = True
        cp1.font.color.rgb = COLOR_ALERT_RED if bg_c != COLOR_LIME_ACID else COLOR_INK_PURE

        cp2 = ctf.add_paragraph()
        cp2.text = desc
        cp2.font.name = FONT_BODY
        cp2.font.size = Pt(10)
        cp2.font.color.rgb = COLOR_INK_PURE
        cp2.space_before = Pt(8)

    s11.notes_slide.notes_text_frame.text = (
        "In the spirit of rigorous engineering transparency, we explicitly document what BuildBench does not yet do. "
        "We do not claim breadboard internal routing exists today, nor do we misrepresent connectivity validation as a numerical SPICE engine. "
        "Maintaining clear boundaries ensures credible engineering delivery."
    )

    # =========================================================================
    # SLIDE 12: CONCLUSION (Dark Theme)
    # =========================================================================
    s12 = prs.slides.add_slide(blank_layout)
    bg12 = s12.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(13.333), Inches(7.5))
    bg12.fill.solid()
    bg12.fill.fore_color.rgb = COLOR_DARK_CARD
    bg12.line.fill.background()

    # Border frame
    c_frame = s12.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(1.0), Inches(1.0), Inches(11.333), Inches(5.5))
    c_frame.fill.solid()
    c_frame.fill.fore_color.rgb = RGBColor(0x19, 0x20, 0x18)
    c_frame.line.color.rgb = COLOR_LIME_ACID
    c_frame.line.width = Pt(2)

    # Badge Pill
    cp_box = s12.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(1.5), Inches(1.5), Inches(2.8), Inches(0.42))
    cp_box.fill.solid()
    cp_box.fill.fore_color.rgb = COLOR_LIME_ACID
    cp_box.line.fill.background()
    tf_cp = cp_box.text_frame
    tf_cp.vertical_anchor = MSO_ANCHOR.MIDDLE
    p_cp = tf_cp.paragraphs[0]
    p_cp.alignment = PP_ALIGN.CENTER
    p_cp.text = "⚡ CONCLUSION & VISION"
    p_cp.font.name = FONT_MONO
    p_cp.font.size = Pt(11)
    p_cp.font.bold = True
    p_cp.font.color.rgb = COLOR_INK_PURE

    # Big quote
    q_box = s12.shapes.add_textbox(Inches(1.5), Inches(2.3), Inches(10.3), Inches(1.8))
    tf_q = q_box.text_frame
    tf_q.word_wrap = True
    p_q = tf_q.paragraphs[0]
    p_q.text = "“BuildBench aims to make electronics practical, interactive, and easier to understand.”"
    p_q.font.name = FONT_HEADING
    p_q.font.size = Pt(32)
    p_q.font.bold = True
    p_q.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)

    # Tagline summary
    motto_box = s12.shapes.add_textbox(Inches(1.5), Inches(4.3), Inches(10.3), Inches(0.8))
    tf_motto = motto_box.text_frame
    p_motto = tf_motto.paragraphs[0]
    p_motto.text = "Build. Connect. Experiment. Learn."
    p_motto.font.name = FONT_MONO
    p_motto.font.size = Pt(22)
    p_motto.font.bold = True
    p_motto.font.color.rgb = COLOR_LIME_ACID

    # Thank you / Q&A
    qa_box = s12.shapes.add_textbox(Inches(1.5), Inches(5.3), Inches(10.3), Inches(0.5))
    tf_qa = qa_box.text_frame
    p_qa = tf_qa.paragraphs[0]
    p_qa.text = "THANK YOU  |  QUESTIONS & TECHNICAL DISCUSSION WELCOME"
    p_qa.font.name = FONT_MONO
    p_qa.font.size = Pt(12)
    p_qa.font.color.rgb = COLOR_INK_MUTED

    s12.notes_slide.notes_text_frame.text = (
        "In conclusion, BuildBench turns intimidating electronic hardware into an engaging, safe, and highly visual learning experience. "
        "By merging 2D schematic logic with 3D spatial assembly, we provide students with the confidence to experiment freely. "
        "Thank you for your time, and we look forward to answering any questions about the platform's architecture and roadmap."
    )

    # Save presentation
    prs.save(PPTX_PATH)
    print(f"Presentation successfully saved to: {PPTX_PATH}")

if __name__ == "__main__":
    create_presentation()
