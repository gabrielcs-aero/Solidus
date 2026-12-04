# Solidus

An open-source, browser-based program for linear-elastic analysis of two-dimensional frames and trusses. Its interface and workflow follow Ftool (PUC-Rio), so anyone who already uses Ftool can work without relearning. The goal is to match Ftool first and then improve on it.

Everything is in one file, `index.html`. Open it in a browser. Nothing to install, no server.

## Use it

- **Open it in your browser:** https://gabrielcs-aero.github.io/Solidus/ (nothing to install; works on Windows, Mac and Linux in Chrome, Edge, Firefox or Safari).
- **Or download it and use it offline:** [Solidus.html](https://github.com/gabrielcs-aero/Solidus/releases/latest/download/Solidus.html), then double-click the file. It is a single file and needs no internet once downloaded.
- **New to it?** Open **Help > Getting Started** in the program: a guided walkthrough that builds a simply supported beam step by step. The [tutorial](TUTORIAL.md) has the same steps with pictures, and a section on every Tools calculator with the course topic it covers.
- Your model is kept in the browser between visits. Use File > Save to keep a copy (Ftool `.ftl` format), and File > Open to load `.ftl` files made by Ftool.

For developers: the sources are in `src/` (`head.html`, the script in numbered parts under `src/js/`, `tail.html`). `python build.py` joins them into `index.html` (no dependencies); `python build.py --check` verifies it is current. Commit the built `index.html` with the sources.

## Features

**Modeling**
- Insert members, nodes and dimension lines with the mouse (snapping to nodes, members and the grid) or in keyboard mode with typed coordinates.
- Members that cross are split automatically, and a node placed on a member divides it.
- Selection by click, Shift-click and fence (left to right selects what is fully inside, right to left selects what it touches).
- Transformations: move, rotate, scale and mirror, typed or with the mouse (Move: origin and end; Rotate: center, start and end of the arc; Scale: origin, reference and transformed vectors; Mirror: two points), with a dashed preview, Maintain topology, Leave original and Invert member orientation. As in Ftool, transformations also work while diagrams, the deformed shape or influence lines are shown (the topology is kept and the results follow).
- Keyboard input dialogs for members (absolute or incremental coordinates), nodes and dimension lines.
- Undo and redo. The model is saved in the browser automatically.

**Attributes** (named lists, applied to the current selection, as in Ftool)
- Materials: generic, steel, concrete, aluminium (E, ν, α).
- Sections: integral properties, rectangle, I, angle, T, C, Z, circle, ring, double angle, girder and box, with Ftool's parameters, its shear-area rules, and its mirror and rotate buttons (the sketch and the properties follow the orientation).
- Profile tables, as in Ftool: Brazilian welded (VS, CS, CVS) and electro-welded (VE) shapes, Gerdau-Açominas W, HP and PEL shapes, AISC W, M and HP shapes, Mills formwork beams and Vallourec circular, square and rectangular tubes (with the preferential lists), chosen by type, nominal depth and position, with the same properties and rules as Ftool.
- Supports: free, fixed or spring in X, Y and rotation; inclined supports; prescribed displacements (settlements), set per load case.
- Rotation releases at nodes and member ends.
- Deformation constraints: axial deformation on or off, shear deformation (Timoshenko), rigid members.

**Loads**
- Nodal forces and moments, member end moments.
- Uniform and linear distributed loads, in global or local axes.
- Thermal loads (temperature change on the top and bottom fibers).

**Results**
- Axial, shear and bending moment diagrams, deformed configuration (with DX, DY, DU, DV or RZ values at the nodes, as in Ftool), support reactions.
- Zoom with the mouse wheel; pan by dragging with the middle or right button (or the left button on empty results, or with Space held).
- Influence lines for axial force, shear and bending moment at any section, and (Solidus) of the displacements DX, DY, DU, DV and rotation RZ of a section, from Maxwell's reciprocity.
- Load trains (moving loads) as in Ftool: concentrated loads, single or full/empty car distributed loads, exterior and interior live loads, impact factor. Envelopes of N, V and M along a path of selected members, with Ftool's rules (train in both directions, critical position for every section, static results optionally added), point queries and the member envelope report. In influence-line mode the train is drawn at its critical positions (maximum and minimum) with their values and locations along the path, as in Ftool; Solidus finds the exact positions. Paths are measured along their horizontal projection, as in Ftool. In editing mode the current train is drawn above the model.
- Ftool's sign conventions (lower fibers, moment drawn on the tension side, configurable).
- Result scale box and slider, step lines and step values (with Ftool's two step modes: equal parts per member, or steps from the member start), point queries by clicking a member (marked on the diagram with the value, as in Ftool), CSV export of line results.

- Right-click reports for nodes and members, and point queries in the message line, in the same wording as Ftool.
- Supports, springs, hinges, rigid members, thermal loads (flames and snowflakes) and reaction arrows are drawn as Ftool draws them, measured from Ftool's own vector export.

**Files**: opens and saves Ftool `.ftl` files (format 401, Ftool 4.x), including supports, springs, settlements, hinges, load trains, units and display settings; Ftool opens files saved by Solidus. Also Solidus `.json` models; Import Properties from either; printing; screen image to the clipboard; Export Model Screen to PNG, SVG, PDF, EPS and PostScript (vector images of the screen) and DXF (the drawing in model coordinates, metres, for CAD).

**Display and options**: white, gray and black backgrounds; display toggles for loads, values, reactions, numbers and orientation; support/hinge, load and text sizes; units and number formatting with Ftool's unit lists and formats (SI and kN-m presets). The menus, dialogs (Units, Sign Convention, Transform, keyboard input, Totals, Window limits) and messages follow Ftool 4.01.

### Beyond Ftool

- **Section stresses**: along every member the model shows either the neutral line inside a strip of the section depth, with the tensioned fibers in red and the compressed ones in blue, or the extreme fiber stresses σ = N/A ∓ M·c/I as diagrams with the largest tension and compression of each member. Click a point on a member to cut it there. Shows N, V and M at the cut, normal stress σ = N/A − M·y/I at the upper and lower fibers, the neutral line y₀ = N·I/(M·A), the shear stress distribution τ = V·Q/(I·b), and the largest tension and compression along the member and in the whole structure. The Tension and Compression buttons move the cut straight to the most stressed fiber. At any fiber y it also gives the shear flow q = V·Q/I with the connector spacing for a given connector capacity, opens Mohr's circle for the plane stress there, and shows the kern of the section with the eccentricity of the normal force. Cutting a member (or selecting one) also makes its section the current one in the Section panel, so the two always agree. A diagram draws the cross-section with both stress distributions.
- **Truss analysis** (Options > Structure Type): every joint is pinned and members carry axial force only. A member-force table marks each member as tension, compression or zero-force, and right-clicking a joint shows its equilibrium (method of joints) with ΣFx = 0 and ΣFy = 0.
- **Free-body diagrams** (results button after Section Stresses): the whole structure with its supports replaced by the reactions, every external action listed with its point of application and its moment about a chosen point, and ΣFx = 0, ΣFy = 0, ΣM = 0 written out with the numbers. With three unknown reaction components the three equations are written with the unknowns and solved, as done by hand. Clicking a member or a node isolates it: its end forces from the analysis, its loads (distributed loads as resultants through their centroid) and its own equilibrium equations.
- **Internal forces at a cut**: in free-body mode a click on a member also cuts it there. The panel gives the member's equations N(x), V(x), M(x) (with dV/dx = q and dM/dx = V, and where V = 0), and the method of sections: the part on either side of the cut as a free body, with N, V and M at the cut solved from its equilibrium. For trusses, Shift+click the members a section line crosses: the part on one side gives their forces from its three equations (moments taken about the point where two of them meet).
- **Animated deformed shape** (not in Ftool 4.01): the play button next to the DX/DY box swings the deformed configuration.
- **Material presets and strengths** (Solidus): a new material can start from a literature preset (A36/MR250 and A572 Gr. 50 steels, 6061-T6 and 2014-T6 aluminium, C25 and C30 concrete by NBR 6118, gray cast iron), which sets E, ν, α and the strengths σY, σt, σc; the strengths are shown and edited in the Material Parameters panel and used by Failure Criteria.
- **Load cases and combinations** (not in the free Ftool 4.01): the Load Case button creates, copies, renames and deletes cases (the load panels edit the current one; prescribed support displacements belong to each case), Load Cmb sets combinations as factors times cases, and the Load Case box shows a case, a combination (free-body diagrams included, with the factored loads) or the envelope of all combinations (N, V, M) with queries and reports.
- **Tools menu** (Mechanics of Solids calculators, grouped in submenus; every diagram in them, and the Section Stresses view, has a PNG button to save it; each formula written with the numbers): plane stress and plane strain transformation with Mohr's circle and the rotated element (also opened from Section Stresses at any fiber of the cut); 3D stress tensor (stress vector on a plane, invariants, characteristic equation, principal stresses and directions, octahedral and von Mises stresses, Mohr's three circles, and a check of the differential equilibrium equations for a stress field given as functions of x, y, z); strain rosettes (rectangular, delta or any three gauge angles: εx, εy, γxy, principal strains and directions, plane-stress principal stresses with E and ν, εz, and a link to Mohr's circle); failure criteria with a Material box that takes any model material with its E, ν, α and strengths (von Mises, Tresca, Mohr-Coulomb, maximum normal stress, with safety factors and the envelopes, plus the largest von Mises stress in every member of the model); composite sections (centroid, Ix, Iy, Ixy with the parallel-axis steps, principal axes, holes, and a button that creates the section); the shear center of thin-walled sections typed as mid-line walls, open or with any number of closed cells (channel, I, angle, Z, hat, box and two-cell presets; closed cells by the no-twist condition ∮q/t ds = 0; shear flow for Vy and Vz with the Iyz terms, drawn on the section); unsymmetrical bending of any model section or typed polygon (Iy, Iz, Iyz, principal axes, Mohr's circle of inertia, σ(y,z) under N, My and Mz, the inclined neutral line and the extreme stresses; N and M taken from the Section Stresses cut); axial deformation of every member (σ = N/A, ε, δ = NL/EA + αΔTL against the elongation from the analysis), with the compatibility equation of a statically indeterminate bar written out and solved for the redundant; deflection by double integration of EI·v″ = M(x) with the constants from the boundary conditions; deflection of a straight beam (several members, hinges included) by singularity functions, with M(x) in Macaulay brackets, the support conditions solved for the constants and checked against the analysis; the unit-load method for the displacement or rotation of any node or any point along a member (virtual system, ∫N·n̄/EA + ∫M·m̄/EI + shear, thermal, spring and support-movement terms per member, checked against the analysis) with the strain energy and Clapeyron's U = W; the force method for statically indeterminate structures (redundants chosen automatically or by hand among reactions, member-end moments and truss member forces; δ₁₀ and f_ij by virtual work, the compatibility equations solved and compared with the stiffness method, final N and M); superposition (each load analyzed alone, the cases summed at any point, and the handbook formula of each case for simply supported beams and cantilevers); torsion of stepped circular shafts and thin-walled closed sections; pressure vessels (thin-walled cylinder and sphere, and the thick-walled Lamé solution with inner and outer pressure, strains and the change of diameter); curved beams (Winkler: neutral surface radius, hyperbolic stress against the straight-beam formula, for rectangle, circle, trapezoid and T sections); Euler buckling of every compressed member (Pcr = π²EI/(KL)², slenderness, safety factor, K editable); linear buckling of the whole frame ((K + λ·Kg)·φ = 0 with the axial forces of the current loads: the first four critical load factors, the buckled shapes and the effective-length factor of each compressed member); second-order (P-Δ and P-δ) analysis with the first- and second-order moments and displacements side by side; vibration modes (frequencies, periods and mode shapes from consistent mass matrices, γ·A/g plus optional load masses).
- **Several models at once, in tabs** (Ftool opens one model per window): a tab strip above the canvas with each model's name and a * when modified; New and + open a new tab, Open loads a file into a new tab (or into the current one when it is an empty untitled model), closing a modified tab asks first. Each tab keeps its own undo history, view, results mode and selection. All open models are kept in the browser between visits; two browser windows of the app share the list of tabs, each with its own current tab, and warn when both edit the same model. Ctrl+Tab (where the browser allows it) or Ctrl+Alt+PageDown / PageUp switch tabs.
- **Help menu** (not in Ftool 4.01): Getting Started, a walkthrough that circles the control to use next, checks each step and can do it for you (draw a beam, material, section, supports, load, diagrams, deflection, a point query, each checked against the hand calculation); links to the [tutorial](TUTORIAL.md) and to the issue tracker.
- **Tools tied to the model** (Solidus): Plane Stress and Mohr's Circle, Stress Tensor, Strain Rosette, Failure Criteria and Unsymmetrical Bending can take their input from any point of the analyzed structure: one shared picker with the member, a position slider, a fiber-height slider and buttons that jump to the member's largest σ1, smallest σ2 or largest τmax, writing where the state comes from (σx = N/A − M·y/I, τxy = −V·Q/(I·b)). Typed values stay available as the other option.
- **Static determinacy**: classifies the structure as hypostatic, isostatic or hyperstatic, with its degree and the count shown (3m + r − 3j − c for frames, m + r − 2j for trusses).

## Not yet implemented

- Export to CGM, DGN and EMF

See [ROADMAP.md](ROADMAP.md) for the full plan, which also covers the content of Mechanics of Solids 1 and 2 at UnB (FGA0154 and FGA0179).

## Verification

The solver uses the direct stiffness method with static condensation for hinges. It has been checked against closed-form results for simply supported and cantilever beams, fixed-end thermal gradients, free thermal expansion, support settlement, spring supports, triangular loads, inclined supports, shear deformation, member end moments, influence lines and a three-hinged frame. Section stresses were checked against hand calculations for rectangular, I, T, circular and box sections, and truss forces and determinacy counts against textbook cases.

It has also been compared with Ftool 4.01 itself on the same `.ftl` files: bending moments, shear forces, axial forces, the deformed shape (tip displacement and rotation), reactions and default diagram scales all match to the digits Ftool shows.

## Disclaimer

Solidus is an independent project. It is not affiliated with or endorsed by Ftool, Tecgraf, PUC-Rio or Marlin. Ftool is developed by Prof. Luiz Fernando Martha at PUC-Rio.

## License

MIT. See [LICENSE](LICENSE).
