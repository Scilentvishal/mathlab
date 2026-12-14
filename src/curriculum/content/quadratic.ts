import type { Lesson } from '../schema';

const tex = String.raw;

export const quadraticLesson: Lesson = {
  id: 'quadratic-equations',
  title: 'Quadratic Equations',
  kind: 'topic',
  classLevels: [10, 11],
  chapterIds: ['c10-quadratic-equations', 'c11-quadratic-equations'],
  completeness: 'complete',
  languagesAvailable: ['en'],
  introduction:
    'A quadratic equation has the form $ax^2 + bx + c = 0$ with $a \\ne 0$. Its graph is a parabola, and its solutions (roots) are the x-values where the parabola crosses the x-axis.',
  learningObjectives: [
    'Identify a, b and c and write an equation in standard form.',
    'Solve by factorisation, completing the square and the quadratic formula.',
    'Use the discriminant to predict the number of real roots before solving.',
    'Connect roots, vertex and the graph of the parabola.',
  ],
  whyLearn:
    'Whenever a quantity depends on the SQUARE of another — area, projectile height, profit as a function of price — maximum/minimum and break-even questions become quadratic equations.',
  prerequisites: ['Linear equations', 'Expanding $(x+p)(x+q)$', 'Square roots', 'Plotting points on a graph'],
  conceptualExplanation:
    'Think of $y = ax^2 + bx + c$ as a curve. Solving $ax^2+bx+c=0$ asks: where is $y=0$? A parabola can cross the x-axis twice, touch it once, or miss it — exactly the three cases the discriminant detects. Moving the sliders changes a, b and c and moves the parabola; roots appear and disappear as the vertex crosses the axis.',
  definition: 'A quadratic equation in x is an equation that can be written as $ax^2 + bx + c = 0$, where a, b, c are real numbers and $a \\ne 0$.',
  formulas: [
    {
      latex: tex`x = \dfrac{-b \pm \sqrt{b^2 - 4ac}}{2a}`,
      name: 'Quadratic formula',
      variables: [
        { symbol: 'a, b, c', meaning: 'coefficients of $x^2$, $x$ and the constant term' },
        { symbol: 'x', meaning: 'unknown; the roots' },
      ],
    },
    {
      latex: tex`D = b^2 - 4ac`,
      name: 'Discriminant',
      variables: [{ symbol: 'D', meaning: '$D>0$: two real roots; $D=0$: one repeated root; $D<0$: no real roots' }],
    },
    {
      latex: tex`\alpha + \beta = -\dfrac{b}{a}, \qquad \alpha\beta = \dfrac{c}{a}`,
      name: 'Sum and product of roots',
      variables: [{ symbol: '\\alpha, \\beta', meaning: 'the two roots' }],
    },
    {
      latex: tex`x_v = -\dfrac{b}{2a}, \qquad y_v = c - \dfrac{b^2}{4a}`,
      name: 'Vertex of the parabola',
      variables: [{ symbol: '(x_v, y_v)', meaning: 'minimum point if $a>0$, maximum if $a<0$' }],
    },
  ],
  derivation: [
    'Start with $ax^2 + bx + c = 0$ and divide by $a$ (allowed since $a \\ne 0$): $x^2 + \\dfrac{b}{a}x + \\dfrac{c}{a} = 0$.',
    'Move the constant: $x^2 + \\dfrac{b}{a}x = -\\dfrac{c}{a}$.',
    'Complete the square by adding $\\left(\\dfrac{b}{2a}\\right)^2$ to both sides: $\\left(x + \\dfrac{b}{2a}\\right)^2 = \\dfrac{b^2}{4a^2} - \\dfrac{c}{a} = \\dfrac{b^2 - 4ac}{4a^2}$.',
    'If the right side is non-negative take square roots: $x + \\dfrac{b}{2a} = \\pm\\dfrac{\\sqrt{b^2-4ac}}{2a}$.',
    'Subtract $\\dfrac{b}{2a}$: $x = \\dfrac{-b \\pm \\sqrt{b^2-4ac}}{2a}$. If $b^2-4ac<0$ the right side is negative while the left is a square, so there is no real root.',
  ],
  proof: {
    statement: 'The real roots of $ax^2+bx+c=0$ ($a\\ne0$) exist iff $b^2-4ac\\ge0$, and are given by the quadratic formula.',
    assumptions: ['$a \\ne 0$', 'Coefficients are real', 'We seek real roots (complex roots are covered in Class 11)'],
    steps: [
      'Every step of the derivation above is reversible (we only divided by a nonzero number, added the same quantity to both sides, and took square roots with ±).',
      'Hence the equation is equivalent to $\\left(x + \\frac{b}{2a}\\right)^2 = \\frac{D}{4a^2}$.',
      'A real square is never negative, so real solutions exist iff $D \\ge 0$; then the two values with ± are exactly the solutions (one when $D=0$). ∎',
    ],
    alternativeProofs: ['Vieta check: for roots $\\alpha, \\beta$ we have $a(x-\\alpha)(x-\\beta)$ expanded equal to $ax^2+bx+c$, giving the sum and product relations.'],
    visualNote: 'The graph shows the parabola for the coefficients you choose and marks the roots computed by the engine. The graph illustrates the result; the algebraic derivation is the proof.',
  },
  visualization: 'quadratic',
  realWorldApplications: [
    { field: 'Physics', description: 'Height of a ball thrown upward: $h = h_0 + v t - \\tfrac12 g t^2$. When does it hit the ground? Set $h=0$ and solve a quadratic in t.' },
    { field: 'Business', description: 'Revenue = price × quantity, with quantity falling as price rises, is a downward parabola; its vertex gives the price that maximises revenue.' },
    { field: 'Area problems', description: 'A rectangular garden with fixed perimeter and a required area leads to a quadratic in the length.' },
  ],
  industryApplications: [
    { field: 'Engineering', description: 'Parabolic shapes appear in reflectors and suspension-bridge main cables under uniform deck load; quadratics are used to model such profiles.' },
    { field: 'Finance', description: 'Break-even points when cost and revenue are quadratic functions of the quantity produced.' },
    { field: 'Computer graphics', description: 'Ray–sphere intersection reduces to solving a quadratic; the discriminant says whether the ray hits.' },
  ],
  examples: {
    beginner: [
      { problem: 'Solve $x^2 - 5x + 6 = 0$.', steps: ['Find two numbers with product 6 and sum −5: −2 and −3.', '$(x-2)(x-3) = 0$', '$x=2$ or $x=3$'], answer: 'x = 2, 3' },
    ],
    intermediate: [
      { problem: 'Solve $2x^2 + 3x - 5 = 0$ with the formula.', steps: ['$a=2,\\ b=3,\\ c=-5$', '$D = 9 + 40 = 49$', '$x = \\dfrac{-3 \\pm 7}{4}$', '$x = 1$ or $x = -\\dfrac{5}{2}$'], answer: 'x = 1, −5/2' },
      { problem: 'For what values of k does $x^2 + kx + 9 = 0$ have equal roots?', steps: ['Equal roots ⇔ $D=0$.', '$k^2 - 36 = 0$', '$k = \\pm 6$'], answer: 'k = 6 or k = −6' },
    ],
    advanced: [
      { problem: 'A ball is thrown up at 20 m/s from a 15 m high platform: $h = 15 + 20t - 5t^2$. When does it land?', steps: ['Landing: $h=0 \\Rightarrow -5t^2 + 20t + 15 = 0 \\Rightarrow t^2 - 4t - 3 = 0$.', '$D = 16 + 12 = 28$, $t = \\dfrac{4 \\pm \\sqrt{28}}{2} = 2 \\pm \\sqrt 7$.', 'Reject the negative value $2-\\sqrt7 \\approx -0.65$ (time cannot be negative) — an extraneous root in this context.', '$t = 2 + \\sqrt 7 \\approx 4.65$ s.'], answer: 'About 4.65 seconds' },
    ],
  },
  commonMistakes: [
    'Forgetting that $a \\ne 0$; if $a=0$ the equation is linear.',
    'Dropping the ± and finding only one root.',
    'Sign errors with $-b$ when b is negative: $-(-5)=5$.',
    'Writing $\\sqrt{b^2 - 4ac}$ as $b - 2\\sqrt{ac}$.',
    'Dividing both sides by x, which loses the root $x=0$.',
    'Accepting roots that make no sense in a word problem (negative length or time).',
  ],
  generatorIds: ['quadratic-roots', 'discriminant-nature'],
  summary: [
    'Standard form $ax^2+bx+c=0$, $a\\ne0$.',
    'Discriminant $D=b^2-4ac$ gives the number of real roots.',
    'Roots by factorisation, completing the square or formula; sum $=-b/a$, product $=c/a$.',
    'Always substitute back / check the context for extraneous roots.',
  ],
};
