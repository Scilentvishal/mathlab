import type { Lesson } from '../schema';

const tex = String.raw;

export const pythagorasLesson: Lesson = {
  id: 'pythagoras-theorem',
  title: 'Pythagoras Theorem and its Converse',
  kind: 'theorem',
  classLevels: [8, 10],
  chapterIds: ['c10-triangles'],
  completeness: 'complete',
  languagesAvailable: ['en'],
  introduction:
    'In a right-angled triangle the three side lengths are not independent: knowing any two forces the third. The Pythagoras theorem states exactly how.',
  learningObjectives: [
    'State the Pythagoras theorem and its converse with their conditions.',
    'Prove the theorem using similar triangles and by area rearrangement.',
    'Find a missing side, and decide whether a triangle is right-angled, acute or obtuse from its sides.',
    'Recognise where right-triangle distance calculations appear in the real world.',
  ],
  whyLearn:
    'Distance is the most basic measurement in geometry. Pythagoras turns horizontal and vertical measurements into a straight-line distance, which is the foundation of coordinate geometry, trigonometry and vector length.',
  prerequisites: ['Squares and square roots', 'Right angle, hypotenuse and legs', 'Area of a square and of a triangle', 'Similar triangles (for Proof 1)'],
  conceptualExplanation:
    'Build a square on each side of a right triangle. The theorem says the area of the big square (on the hypotenuse) equals the combined area of the two smaller squares. It is a statement about AREAS that happens to give a relation between LENGTHS. It holds only when one angle is exactly $90^\\circ$ â€” if the angle is larger, the big square is too large; if smaller, too small. That observation is the converse.',
  definition:
    'In a right-angled triangle, the square of the hypotenuse (the side opposite the right angle) equals the sum of the squares of the other two sides.',
  formulas: [
    {
      latex: tex`c^2 = a^2 + b^2`,
      name: 'Pythagoras theorem',
      variables: [
        { symbol: 'a, b', meaning: 'legs (sides forming the right angle)' },
        { symbol: 'c', meaning: 'hypotenuse (longest side, opposite the right angle)' },
      ],
    },
    {
      latex: tex`c = \sqrt{a^2 + b^2}, \qquad a = \sqrt{c^2 - b^2}`,
      name: 'Solving for a side',
      variables: [{ symbol: '\\sqrt{\\;}', meaning: 'positive square root â€” lengths are positive' }],
    },
    {
      latex: tex`d = \sqrt{(x_2-x_1)^2 + (y_2-y_1)^2}`,
      name: 'Distance formula (consequence)',
      variables: [
        { symbol: '(x_1,y_1),(x_2,y_2)', meaning: 'two points in the plane' },
      ],
    },
  ],
  derivation: [
    'Take right triangle ABC with the right angle at B: legs AB and BC, hypotenuse AC.',
    'Draw the altitude BD from B perpendicular to AC. It splits the triangle into two smaller right triangles.',
    'Each smaller triangle shares an angle with the big one and has a right angle, so by AA similarity: $\\triangle ABD \\sim \\triangle ABC$ and $\\triangle BCD \\sim \\triangle ABC$.',
    'From similarity, corresponding sides are proportional, giving $AB^2 = AD\\cdot AC$ and $BC^2 = DC\\cdot AC$.',
    'Adding: $AB^2 + BC^2 = AC\\,(AD + DC) = AC\\cdot AC = AC^2$. Writing $a=AB$, $b=BC$, $c=AC$ this is $a^2+b^2=c^2$.',
  ],
  proof: {
    statement: 'If $\\triangle ABC$ has a right angle at B, then $AB^2 + BC^2 = AC^2$.',
    assumptions: ['The triangle lies in a Euclidean plane.', 'Angle B is exactly $90^\\circ$.', 'Similarity criteria (AA) are accepted.'],
    steps: [
      'Draw BD âŸ‚ AC with D on AC (it lies between A and C because angles A and C are acute).',
      '$\\angle A$ is common to $\\triangle ABD$ and $\\triangle ABC$, and $\\angle ADB = \\angle ABC = 90^\\circ$, so $\\triangle ABD \\sim \\triangle ABC$ (AA).',
      'Therefore $\\dfrac{AB}{AC} = \\dfrac{AD}{AB}$, i.e. $AB^2 = AD\\cdot AC$.',
      'Similarly $\\angle C$ is common to $\\triangle BCD$ and $\\triangle ABC$ with right angles at D and B, so $\\dfrac{BC}{AC} = \\dfrac{DC}{BC}$, i.e. $BC^2 = DC\\cdot AC$.',
      'Add: $AB^2 + BC^2 = AC(AD + DC) = AC^2$ since $AD + DC = AC$. âˆŽ',
    ],
    alternativeProofs: [
      'Area rearrangement: place four copies of the right triangle (legs a, b, hypotenuse c) inside a square of side $a+b$ in two arrangements. The leftover area is $c^2$ in one and $a^2 + b^2$ in the other; equating gives $c^2 = a^2 + b^2$. This relies on the central quadrilateral being a square (angles sum to $180^\\circ$ on a straight line).',
      'Converse: given triangle with $c^2 = a^2 + b^2$, construct a right triangle with legs a and b. By the theorem its hypotenuse squares to $a^2+b^2 = c^2$, so it has hypotenuse c. By SSS the two triangles are congruent, so the original has a right angle.',
    ],
    visualNote:
      'The interactive diagram shows the three squares for any triangle you create â€” this is an ILLUSTRATION that confirms the relation numerically for each example. It is not itself a proof; the logical proof is the numbered steps above.',
  },
  visualization: 'pythagoras',
  realWorldApplications: [
    { field: 'Construction', description: 'Checking that a corner is square: the 3-4-5 rule. Measure 3 units along one wall, 4 along the other; the diagonal must be 5 for a right angle (converse).' },
    { field: 'Land surveying', description: 'Computing the straight-line distance across a field from perpendicular eastâ€“west and northâ€“south measurements.' },
    { field: 'Navigation', description: 'Straight-line distance after travelling east then north on a flat map region.' },
  ],
  industryApplications: [
    { field: 'Computer graphics', description: 'The distance between two pixels or game objects is computed with the distance formula derived from this theorem (often comparing squared distances to avoid the square root).' },
    { field: 'Engineering', description: 'Length of a diagonal brace for a rectangular frame, or a ladder of length c reaching height a when its foot is b from the wall.' },
    { field: 'Architecture', description: 'Rafter length for a roof given its span and rise (for a symmetric gable, half-span and rise are the legs).' },
  ],
  examples: {
    beginner: [
      { problem: 'Legs of a right triangle are 6 cm and 8 cm. Find the hypotenuse.', steps: ['$c^2 = 6^2 + 8^2 = 36 + 64 = 100$', '$c = \\sqrt{100} = 10$'], answer: '10 cm' },
    ],
    intermediate: [
      { problem: 'A 13 m ladder leans on a wall with its foot 5 m from the wall. How high does it reach?', steps: ['Ladder is the hypotenuse: $c=13$, one leg $b=5$.', '$a^2 = 13^2 - 5^2 = 169 - 25 = 144$', '$a = 12$'], answer: '12 m' },
      { problem: 'Is a triangle with sides 7, 24, 25 right-angled?', steps: ['Longest side is 25: $25^2 = 625$.', '$7^2 + 24^2 = 49 + 576 = 625$.', 'Equal, so by the converse the triangle is right-angled.'], answer: 'Yes, right angle opposite the side 25' },
    ],
    advanced: [
      { problem: 'In a rhombus the diagonals are 16 cm and 30 cm. Find its side.', steps: ['The diagonals of a rhombus bisect each other at right angles.', 'Half-diagonals are 8 and 15 and form the legs of a right triangle whose hypotenuse is the side.', '$s^2 = 8^2 + 15^2 = 64 + 225 = 289$, so $s = 17$.'], answer: '17 cm' },
    ],
  },
  commonMistakes: [
    'Using the formula on a triangle that is not right-angled.',
    'Treating a leg as the hypotenuse: $c$ is always the LONGEST side.',
    'Writing $c = a + b$ or forgetting to square-root at the end.',
    'Forgetting that $a^2 - b^2 \\ne (a-b)^2$ when finding a missing leg.',
    'Testing the converse with the wrong side as the largest one.',
  ],
  generatorIds: ['pythagoras-hypotenuse', 'bpt-missing-side'],
  summary: [
    'Right triangle: $c^2 = a^2 + b^2$, with c the hypotenuse.',
    'Converse: if $c^2 = a^2 + b^2$ for the longest side c, the triangle is right-angled. If $c^2 < a^2 + b^2$ it is acute; if $c^2 > a^2 + b^2$ it is obtuse.',
    'Distance formula is the theorem applied to coordinates.',
  ],
};

