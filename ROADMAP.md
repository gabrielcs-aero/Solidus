# Roadmap

Solidus grows in three stages. First it matches Ftool. Then it covers the content of Mechanics of Solids 1 and 2 as taught at UnB (Faculdade UnB Gama), so the same model that gives the diagrams also gives the equilibrium, stresses, deformations and checks taught in those courses.

Every new result should be traceable: show the formula used and the values that went into it, so the tool can be used to check homework, not only to get a number.

## Stage 1: Ftool parity

Done: modeling, attributes, loads, diagrams, deformed shape, reactions and influence lines (see the README).

Still to do:
- [x] Load trains (moving loads) and load-train envelopes
- [x] Influence-line display of the load train's critical positions
- [x] Load cases, load combinations and their envelopes (Load Case and Load Cmb buttons, Load Case box; not in the free Ftool 4.01)
- [x] Profile tables (welded, electro-welded, Gerdau-AcoMinas, AISC, Mills, Vallourec)
- [x] Section parameters as in Ftool (Angle d b t, Z d b t, Double Angle d b t e, Box d b tw tf, Girder Section) and their `.ftl` order
- [x] Mirror and rotate buttons for sections (orientation code in `.ftl`)
- [x] Member and node reports with Ftool's exact layout (orientation names, inclination, prescribed displacements, springs)
- [x] "Maintain Topology" and Ftool's Transform panel
- [x] Ftool's dialogs: Units & Number Formatting, Sign Convention, keyboard input, Totals, Window limits, Credits
- [x] Step modes, step lines and values, influence-line display as in Ftool
- [x] Mouse-driven transformations (Ftool manual 2.7)
- [x] Animated deformed shape (not in Ftool 4.01): play button next to the deformed-component box
- [x] Reading Ftool `.ftl` files (lists, sections, materials, dimension lines, supports, member attributes)
- [x] Reading springs, prescribed displacements, node hinges, units and display sizes from `.ftl`
- [x] Writing `.ftl` files (Ftool opens them)
- [x] Load trains in `.ftl`
- [x] Editing Mode "None" at startup, Ftool's reaction report (springs, inclined axes) and hinge drawing
- [x] Export Model Screen to DXF and SVG
- [x] Support, spring, hinge, rigid-member, thermal-load and reaction drawing as in Ftool; report wording for rigid members and members without loads
- [x] Export Model Screen formats: PDF, EPS and PostScript (own writers); EMF, CGM and DGN stay disabled

Maintenance: [x] sources split into `src/` with `build.py` (session 6).

## Stage 2: Mechanics of Solids 1 (FGA0154)

Follows the course content in order: rigid-body equilibrium, structural analysis, stresses and strains, axial deformation, and geometry of masses.

**1. Equilibrium of rigid bodies**
- [x] Free-body diagram of the whole structure or of any member or node, with loads and reactions drawn as vectors
- [x] Equilibrium equations written out (ΣFx = 0, ΣFy = 0, ΣM = 0) with the numbers substituted, and solved for the reactions when there are three unknowns
- [x] Supports and static determinacy: count reactions and releases, and classify the structure as hypostatic (unstable), isostatic (determinate) or hyperstatic (indeterminate), with its degree

**2. Structural analysis**
- [x] External forces (loads and reactions) and internal-force diagrams N, V, M
- [x] Internal forces at a chosen cut, shown as a free-body diagram of each side
- [x] Equations of N(x), V(x) and M(x) for each member, and the relations dV/dx = −q and dM/dx = V
- [x] Truss analysis: a truss mode with pin-jointed, axial-only members, a member-force table marked tension or compression, zero-force members highlighted, and the method of joints shown for any joint
- [x] Method of sections shown step by step for a chosen cut (frames: one cut; trusses: the members a section crosses)

**3. Stresses and strains**
- [x] Concept of stress: normal and shear stress on a cut, σ = N/A and average τ = V/A
- [x] General state of stress and strain at a point (Tools > Stress Tensor; strain in Tools > Plane Stress)
- [x] Plane stress and plane strain: transformation to any angle
- [x] Mohr's circle, with principal stresses, maximum shear stress and their directions

**4. Deformation under axial load**
- [x] Normal stress, strain and elongation of each member, δ = NL/(EA)
- [x] Statically determinate axial structures
- [x] Statically indeterminate axial structures: elongations checked against the displacements (compatibility), and the compatibility equation written out for a straight bar between two supports (force method: the far support replaced by its force X, δ⁰ + X·ΣL/EA = Δ, with thermal loads and axial distributed loads)
- [x] Temperature effects: free thermal elongation and the stresses it causes when restrained

**5. Geometry of masses**
- [x] Centroid of any section, including composite sections built from rectangles, circles and other shapes, with holes
- [x] Moments of inertia with the parallel-axis theorem steps shown
- [x] Product of inertia, principal axes

## Stage 3: Mechanics of Solids 2 (FGA0179)

Follows the course content in order: stress analysis, theory of elasticity, failure criteria and beam deflection.

**1. Stress analysis**
- [x] Torsion: circular shafts, τ = T·r/J and angle of twist φ = TL/(GJ), stepped shafts, and thin-walled closed sections with shear flow q = T/(2A_m). A plane frame has no torque, so this is a separate shaft calculator inside the app.
- [x] Pure bending: normal stress at any point of a section, σ = M·y/I, chosen by clicking a member
- [x] Normal stress diagram over the cross-section, with maximum tension and compression
- [x] Neutral line position, y₀ = N·I/(M·A), drawn on the section
- [x] Neutral line drawn along the member, with the tension and compression zones (Section Stresses, "Along the members")
- [x] Transverse loading: shear stress distribution τ = V·Q/(I·b)
- [x] Shear flow in built-up sections: q = V·Q/I at any fiber and the connector spacing s = F/q (Section Stresses)
- [x] Combined loading: axial force plus bending (σ = N/A ± M·c/I), with the largest tension and compression along each member
- [x] Core (kern) of the section in the plane of bending, with the eccentricity e = −M/N at the cut
- [x] Stress envelope diagrams along each member: the extreme fiber stresses with the largest tension and compression written

**2. Theory of elasticity**
- [x] Stress vector on a plane with normal n, t = σ·n, split into normal and shear parts
- [x] Cauchy stress tensor: enter a 3×3 tensor (a point of the model gives plane stress through Section Stresses > Mohr's circle)
- [x] Invariants I₁, I₂, I₃
- [x] Principal stresses and directions as the eigenvalue/eigenvector problem, with the characteristic equation shown
- [x] Differential equilibrium equations: check whether a given stress field satisfies ∂σᵢⱼ/∂xⱼ + bᵢ = 0 (at a point, numerically)

**3. Failure criteria**
- [x] von Mises and Tresca checks, with a utilization ratio per member and per point
- [x] Mohr-Coulomb criterion, drawn in the σ1-σ2 plane and on Mohr's circle (envelope τ = c − σ·tanφ tangent to the uniaxial circles)

**4. Deflection of beams**
- [x] Deflection and slope with values (deformed shape, point queries, Tools > Deflection)
- [x] Double integration of EI·v'' = M(x), with the boundary conditions shown
- [x] Singularity functions (Macaulay brackets) for a beam made of several members, with hinges (Tools > Deflection by Singularity Functions)
- [x] Superposition: each load case alone, summed at a point, with the handbook formulas for simply supported beams and cantilevers (Tools > Superposition)

## Working with models

- [x] Several models open at once, one per tab, each with its own undo history, view, results mode and selection; kept in the browser between visits; safe with two windows open

## Polish (session 8)

- [x] Every Tools dialog reviewed at a wide window; labels, the Torsion table and the Torsion G field fixed
- [x] Compared again with Ftool 4.01 on the owner's current `projeto.ftl` (tip −61.60 mm, equal)

## New analyses (session 8)

- [x] Second-order (P-Delta) analysis (Tools > Buckling)
- [x] Vibration modes and frequencies (Tools > Dynamics)
- [x] Influence lines of displacements and rotations

## Gaps closed in session 8

- [x] Prescribed support displacements per load case
- [x] Free-body diagrams of load combinations
- [x] Unit-load method at any point along a member
- [x] Shear center of closed thin-walled sections (any number of cells)
- [ ] `.ftl` files keep only the current load case: Ftool's format has no load cases (use the Solidus `.json` save to keep them all)

## Tools tied to the model

- [x] One shared point picker (member, position, fiber height, jumps to the largest σ1, smallest σ2, largest τmax) feeding Mohr's circle, Stress Tensor, Strain Rosette (predicted gauge readings), Failure Criteria (with the member's material) and Unsymmetrical Bending (section, N and M of the member)

## Learning aids

- [x] Help > Getting Started: guided walkthrough in the program (simply supported beam, from drawing to a point query)
- [x] [TUTORIAL.md](TUTORIAL.md): the same steps with screenshots, and one section per Tools calculator with its course topic

## Beyond the courses

Useful topics that are not in these two syllabi, for later:
- [x] Buckling: Euler critical load per member, P_cr = π²EI/(KL)², slenderness (Tools > Euler Buckling; K guessed from the end conditions, editable)
- [x] Linear buckling of the whole frame (Tools > Frame Buckling: critical load factors, mode shapes, effective lengths)
- [x] Unsymmetrical (oblique) bending: principal axes, Mohr's circle for inertia and the inclined neutral line (Tools > Unsymmetrical Bending)
- [x] Energy methods: strain energy, Castigliano's theorem and the unit-load method (Tools > Unit-Load Method and Strain Energy)
- [x] Force method for indeterminate structures, compared with the stiffness solution (Tools > Force Method)
- [x] Strain gauges and rosettes (Tools > Strain Rosette)
- [x] Shear center of open thin-walled sections (Tools > Shear Center)
- [x] Thin-walled pressure vessels and curved beams (Tools > Pressure Vessels, Tools > Curved Beams; thick-walled Lamé solution included)
