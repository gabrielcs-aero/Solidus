# Solidus tutorial

This guide has two parts:

1. **Getting Started**: build a simply supported beam step by step and read its results. The same steps run inside the program under **Help > Getting Started**, which circles the control to use next and can do each step for you.
2. **The Tools menu**: one short section per Mechanics of Solids calculator, saying what it does and which topic of UnB's FGA0154 (Mechanics of Solids 1) or FGA0179 (Mechanics of Solids 2) it covers.

Open Solidus at https://gabrielcs-aero.github.io/Solidus/ or download [Solidus.html](https://github.com/gabrielcs-aero/Solidus/releases/latest/download/Solidus.html) and double-click it. Solidus follows Ftool's interface, so this tutorial also works as an introduction to Ftool's way of working. Units in this guide are the defaults: kN and m, section sizes in mm, stresses and E in MPa.

![The Help menu](docs/img/tut-00-help-menu.png)

## Part 1. Getting Started: a simply supported beam

The beam: span L = 6 m, pinned at the left end, on a roller at the right end, concrete (E = 25 GPa), rectangular section 200 × 500 mm, uniform load q = 10 kN/m downward.

### Welcome

Open **Help > Getting Started**. The card at the bottom left explains each step; the orange ring marks the control to use next, and the line under the text says what to do. **Do it for me** performs the step; **Next** and **Back** move between steps at any time; you can drag the card by its title bar.

Start from an empty model with **New** (the first toolbar button, or **+** in the tab strip above the canvas). The new model opens in its own tab; the one you had stays in its tab.

![Welcome](docs/img/tut-01-welcome.png)

### Step 1. Draw the member

Turn on **Grid** and **Snap** in the bar at the bottom (spacing X = Y = 1 m). Choose **Insert member** in the left toolbar and click two grid points 6 m apart on a horizontal line; the X and Y boxes at the bottom show the cursor position. Alternatively press **K** (keyboard mode) and type the coordinates of both ends, (0, 0) and (6, 0). Press **Fit** (F) if the beam is out of view.

![Draw the member](docs/img/tut-02-draw.png)

### Step 2. Material

Open **Material Parameters** (first button of the attributes toolbar). Press **Create new**, type a label (Concrete) and pick **Concrete Isotropic** in the type list: the material is created with E = 25000 MPa, ν = 0.2. Press **Apply current to all members**.

![Material](docs/img/tut-03-material.png)

### Step 3. Cross-section

Open **Section Properties**, press **Create new**, type a label (Beam 20x50) and tick **Rectangle** under Parameterized. Type **d = 500** and **b = 200** (mm), pressing Enter after each. The panel computes A = b·d = 1.0 × 10⁵ mm² and I = b·d³/12 = 2.083 × 10⁹ mm⁴. Press **Apply current to all members**.

![Section](docs/img/tut-04-section.png)

### Step 4. Supports

Choose **Select** and click the **left node**. Open **Support Conditions**, tick **Fix** for X and Y and **Free** for rotation, and press **Apply current support conditions to selected nodes**: a pinned support. Then click the **right node**, tick **Free** for X (Y stays fixed) and apply again: a roller. The structure is now isostatic (3 reactions, 3 equations).

![Supports](docs/img/tut-05-supports.png)

### Step 5. Load

Open **Uniform Loading**, press **Create new**, type a label (q) and press **Done**. Type **Qy = −10** kN/m and press Enter (negative means downward, in global axes). Click the beam to select it and press **Apply current to selected members**.

![Load](docs/img/tut-06-load.png)

### Step 6. Diagrams N, V, M

Press **Axial Force**, **Shear Force** and **Bending Moment** in the results toolbar (top right). Solidus analyzes the model and draws each diagram. Check them by hand:

- reactions R = qL/2 = 10 · 6 / 2 = **30 kN** at each support (Display > Reactions draws them);
- N = 0 everywhere;
- V varies linearly from +30 kN to −30 kN;
- M is a parabola with its maximum at mid-span, qL²/8 = 10 · 6² / 8 = **45 kNm**.

The slider at the top right changes the diagram scale.

![Shear force](docs/img/tut-07-shear.png)

![Bending moment with reactions](docs/img/tut-08-moment.png)

### Step 7. Deformed shape

Press **Deformed Configuration**. The shape is drawn magnified; the box beside the button (DY) writes the vertical displacement at the nodes, zero at both supports. Click the middle of the beam: the message line gives the displacement there, Dy = −3.240 mm. By hand:

v = 5qL⁴ / (384EI) = 5 · 10 · 6⁴ / (384 · 2.5 × 10⁷ · 2.0833 × 10⁻³) = 3.240 × 10⁻³ m = **3.240 mm** (kN and m).

![Deformed shape](docs/img/tut-09-deformed.png)

### Step 8. Value at a point

Back in **Bending Moment**, click the beam at x = 2 m from the left support. The point is marked in red on the diagram and the message line writes `Bending moment at local pos.: x = 2.00 m  L = 6.00 m  -  Value: 40.0 kNm`, as Ftool does. By hand, M(x) = qx(L − x)/2 = 10 · 2 · 4 / 2 = **40 kNm**. Typing a **Step** (top bar) of 0.5 m makes the queries snap to half metres.

![Point query](docs/img/tut-10-query.png)

### Where to go next

Save the model with **File > Save** (Ftool `.ftl` format; File > Open reads Ftool's files). Then try:

- right-click a member or a node for its report;
- **Section Stresses** and **Free-Body Diagram**, the last two buttons of the results toolbar (stresses in any cross-section; free-body diagrams with the equilibrium equations written out; internal forces at a cut);
- **Options > Structure Type > Truss** for trusses (member-force table, method of joints and of sections);
- the **Tools** menu, below.

![The Tools menu](docs/img/tut-11-next.png)

## Part 2. The Tools menu

Each calculator opens in its own window. Five of them (Plane Stress and Mohr's Circle, Stress Tensor, Strain Rosette, Failure Criteria, Unsymmetrical Bending) have a **From the model** option: pick a member, slide to a position x along it and a fiber height y across the section (or jump to the member's largest σ1, smallest σ2 or largest τmax), and the tool takes the stress state there, σx = N/A − M·y/I and τxy = −V·Q/(I·b), with the member's material and section. They open on the Section Stresses cut when there is one, and all five share the point picked last. Formulas are written with the numbers substituted, so a result can be checked by hand, and every diagram has a **PNG** button to save it. Many of them work on the current model (its members, sections, materials and analysis results); the others take typed values. The pictures below use the program's built-in example (a 5 m cantilever) unless noted.

Course codes: **MS1** = FGA0154 Mechanics of Solids 1, **MS2** = FGA0179 Mechanics of Solids 2 (UnB). "Beyond" marks topics outside both syllabi.

### Stress and Strain

**Plane Stress and Mohr's Circle** (MS1: stresses and strains; plane stress and plane strain, Mohr's circle). Type σx, σy, τxy (or the strains) and an angle θ: the stresses on the rotated element, the principal stresses and their directions, the maximum in-plane and absolute shear stress, Mohr's circle and both elements drawn. With From the model it follows any point of the structure; Section Stresses also opens it at a fiber of its cut.

![Plane stress and Mohr's circle](docs/img/tool-mohr.png)

**Stress Tensor (3D)** (MS2: theory of elasticity). A 3×3 Cauchy tensor: the stress vector on a plane with normal n and its normal and shear parts, the invariants I₁, I₂, I₃, the characteristic equation, principal stresses and directions, octahedral and von Mises stresses, Mohr's three circles, and a check of the differential equilibrium equations for a stress field given as functions of x, y, z.

![Stress tensor](docs/img/tool-tensor.png)

**Strain Rosette** (MS1: strains; strain gauges are Beyond). Rectangular (0/45/90), delta (0/60/120) or any three gauge angles: εx, εy, γxy, principal strains and directions, the plane-stress principal stresses from E and ν, εz, and a button that opens Mohr's circle of the strains. From the model: the readings three gauges would show at the picked point (Hooke's law with the member's E and ν).

![Strain rosette](docs/img/tool-ros.png)

**Failure Criteria** (MS2: failure criteria). von Mises, Tresca, Mohr-Coulomb and maximum normal stress (Rankine) for a plane stress state, with the safety factors and the envelopes drawn in the σ1–σ2 plane and on Mohr's circle. The Material box takes any model material with its strengths. From the model: the principal stresses at the picked point, checked with that member's material. Below, the largest von Mises stress σv = √(σ² + 3τ²) in every member of the model.

![Failure criteria](docs/img/tool-fail.png)

### Cross-Sections

**Composite Section** (MS1: geometry of masses). A section made of rectangles, circles, right triangles and semicircles, with holes: area, centroid, Ix, Iy, Ixy with the parallel-axis steps in a table, principal axes and moments. A button creates the result as a section of the model.

![Composite section](docs/img/tool-comp.png)

**Unsymmetrical Bending** (Beyond; uses MS1 geometry of masses and MS2 bending). Any model section or a typed polygon: Iy, Iz, Iyz, principal axes, Mohr's circle of inertia, the stress σ(y, z) under N, My and Mz with the general formula, the inclined neutral line and the extreme stresses. From the model: the member's section and its N and M at the picked position (Mz stays typed, for bending out of the frame's plane).

![Unsymmetrical bending](docs/img/tool-obl.png)

**Shear Center** (Beyond; MS2 shear flow). Thin-walled sections typed as mid-line walls, open or closed with any number of cells (channel, I, angle, Z, hat, box and two-cell presets; a closed cell gets the circulating flow that makes ∮q/t ds = 0): shear flow for Vy and Vz with the product-of-inertia terms, drawn on the section, and the position of the shear center.

![Shear center](docs/img/tool-sc.png)

### Axial Deformation

**Axial Deformation** (MS1: deformation under axial load, thermal effects, statically indeterminate bars). For every member: σ = N/A, ε, δ = NL/EA + αΔT·L, compared with the elongation from the analysis. For a straight bar held at both ends, the compatibility equation is written out and solved for the redundant.

![Axial deformation](docs/img/tool-axial.png)

### Deflection

**Double Integration** (MS2: deflection of beams). EI·v″ = M(x) for a member, integrated twice, with the constants from the boundary conditions, the slope and deflection equations, and the curve compared with the analysis.

![Double integration](docs/img/tool-defl.png)

**Singularity Functions** (MS2: deflection of beams). A straight beam made of several members, hinges included: M(x) written with Macaulay brackets ⟨x − a⟩ⁿ, the support conditions solved for the constants, and the deflection checked against the analysis.

![Singularity functions](docs/img/tool-sing.png)

**Superposition** (MS2: deflection of beams). Each load of the model analyzed alone, the cases summed at any point, and for simply supported beams and cantilevers the handbook formula of each case.

![Superposition](docs/img/tool-sup.png)

### Energy Methods

**Unit-Load Method and Strain Energy** (Beyond). The displacement or rotation of any node, or of any point along a member, by virtual work: the virtual system, ∫N·n̄/EA + ∫M·m̄/EI plus shear, thermal, spring and support-movement terms per member, checked against the analysis; the strain energy U and Clapeyron's U = W.

![Unit-load method](docs/img/tool-ulm.png)

**Force Method** (Beyond; MS1 indeterminate structures). For statically indeterminate structures: redundants chosen automatically or by hand among reactions, member-end moments and truss member forces; δ₁₀ and f_ij by virtual work, the compatibility equations solved and compared with the stiffness method, and the final N and M. Picture: the tutorial beam with its left end fixed (propped cantilever), giving R = 3qL/8 = 22.5 kN.

![Force method](docs/img/tool-fm.png)

### Buckling

**Euler Buckling of Members** (Beyond). For every compressed member: Pcr = π²EI/(KL)², slenderness λ = KL/r, critical stress and safety factor, with K guessed from the end conditions and editable.

![Euler buckling](docs/img/tool-buck.png)

**Frame Buckling** (Beyond). Linear buckling of the whole structure, (K + λ·Kg)·φ = 0 with the axial forces of the current loads: the first four critical load factors, the buckled shapes, and the effective-length factor of each compressed member. Picture: a 4 m pinned column of the tutorial's section under 100 kN, giving λ·N = π²EI/L² = 32 129 kN (K = 1).

![Frame buckling](docs/img/tool-fbuck.png)

**Second-Order Analysis (P-Delta)** (Beyond). Equilibrium on the deformed shape: (K + K_G)·D = F with the axial forces of the first-order analysis, compressed members split so the curvature along them (P-δ) counts too. First- and second-order moments and displacements side by side, the ratio M₂/M₁, the first critical load factor and the estimate 1/(1 − 1/λ₁). Picture: the tutorial beam with 5000 kN of axial compression: mid-span M grows from 45.0 to 70.0 kNm (exact beam-column formula 69.96 kNm).

![Second-order analysis](docs/img/tool-pdelta.png)

### Dynamics

**Vibration Modes** (Beyond). Natural frequencies and mode shapes, K·φ = ω²·M·φ, with consistent mass matrices from each member's mass per length γ·A/g (optionally the downward loads taken as masses): ω, f and T of the first six modes and each shape drawn. Picture: the tutorial beam, f₁ = 19.726 Hz against (π/2L²)·√(EI/m̄) = 19.726 Hz.

![Vibration modes](docs/img/tool-vib.png)

### Other calculators

**Torsion** (MS2: stress analysis, torsion). Stepped circular shafts (τ = T·r/J, φ = TL/GJ per segment, torque diagram) and thin-walled closed sections (q = T/2Am, angle of twist).

![Torsion](docs/img/tool-tors.png)

**Pressure Vessels** (Beyond). Thin-walled cylinder and sphere (hoop and axial stresses), and the thick-walled Lamé solution with inner and outer pressure, the strains and the change of diameter.

![Pressure vessels](docs/img/tool-pv.png)

**Curved Beams** (Beyond). Winkler's theory: radius of the neutral surface, hyperbolic stress distribution compared with the straight-beam formula, for rectangle, circle, trapezoid and T sections.

![Curved beams](docs/img/tool-cb.png)

### Not in the Tools menu

Some course topics are in the main program rather than in Tools:

- **Free-body diagrams, equilibrium equations, static determinacy** (MS1: equilibrium of rigid bodies): the Free-Body Diagram results button and File > Totals.
- **Influence lines of displacements** (Beyond): in influence-line mode the Deformed button gives the influence line of DX, DY, DU, DV or RZ at the picked section (Maxwell's reciprocity: the deflected shape under a unit load there).
- **N, V, M diagrams, internal forces at a cut, N(x), V(x), M(x) equations, trusses by joints and sections** (MS1: structural analysis): the diagram buttons, the Free-Body Diagram button, and Options > Structure Type > Truss.
- **Normal and shear stresses in a section, neutral line, shear flow, kern, combined loading** (MS2: stress analysis): the Section Stresses results button.
