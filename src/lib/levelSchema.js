export const manifestSchema = {
  type: 'object',
  required: ['version', 'packs'],
  additionalProperties: false,
  properties: {
    version: { type: 'number' },
    packs: {
      type: 'array',
      items: {
        type: 'object',
        required: ['id', 'title', 'file', 'order'],
        additionalProperties: false,
        properties: {
          id: { type: 'string' },
          title: { type: 'string' },
          file: { type: 'string' },
          order: { type: 'number' },
        },
      },
    },
  },
}

const candidateSchema = {
  type: 'object',
  required: ['id', 'code', 'note'],
  additionalProperties: false,
  properties: {
    id: { type: 'string' },
    code: { type: 'string' },
    note: { type: 'string' },
  },
}

const slotSchema = {
  type: 'object',
  required: ['id', 'label', 'candidates', 'correct', 'optimal'],
  additionalProperties: false,
  properties: {
    id: { type: 'string' },
    label: { type: 'string' },
    candidates: { type: 'array', minItems: 1, items: candidateSchema },
    correct: { type: 'array', minItems: 1, items: { type: 'string' } },
    optimal: { type: 'string' },
  },
}

const testSchema = {
  type: 'object',
  required: ['args', 'expect'],
  additionalProperties: false,
  properties: {
    args: { type: 'array' },
    expect: {},
  },
}

export const levelSchema = {
  type: 'object',
  required: [
    'id', 'pack', 'title', 'family', 'difficulty', 'order', 'brief',
    'constraints', 'skeleton', 'slots', 'tests', 'scaling', 'par',
    'hints', 'teaches',
  ],
  additionalProperties: false,
  properties: {
    id: { type: 'string' },
    pack: { type: 'string' },
    title: { type: 'string' },
    family: { type: 'string' },
    difficulty: { type: 'number' },
    order: { type: 'number' },
    brief: { type: 'string' },
    constraints: { type: 'array', items: { type: 'string' } },
    skeleton: { type: 'string' },
    slots: { type: 'array', minItems: 1, items: slotSchema },
    tests: { type: 'array', minItems: 1, items: testSchema },
    scaling: {
      type: 'object',
      required: ['generator', 'sizes'],
      additionalProperties: false,
      properties: {
        generator: { type: 'string' },
        sizes: { type: 'array', minItems: 1, items: { type: 'number' } },
      },
    },
    par: {
      type: 'object',
      required: ['time', 'space'],
      additionalProperties: false,
      properties: {
        time: { type: 'string' },
        space: { type: 'string' },
      },
    },
    hints: { type: 'array', items: { type: 'string' } },
    teaches: {
      type: 'object',
      required: ['title', 'body'],
      additionalProperties: false,
      properties: {
        title: { type: 'string' },
        body: { type: 'string' },
      },
    },
  },
}
