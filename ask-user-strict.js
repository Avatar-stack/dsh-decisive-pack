/**
 * Strict-schema `ask_user_question` tool plugin.
 *
 * Root cause fixed:
 *   The stock `@deepseek-ai/dsh-tool-ask-user` sets `additionalProperties: true`
 *   on `questions.items` and `options.items` with `options` optional. Under
 *   llama.cpp JSON-Schema GBNF grammar decoding (e.g. `qwen4-unc`), a minor key
 *   slip after `"multi_select": true,` produces `"options [{": null` as a legal
 *   additional property and flattens subsequent choices into top-level
 *   `questions[]` items with empty `question: ""` and no `options`, rendering
 *   blank choice cards in the DSH GUI.
 *
 *   Setting `additionalProperties: false` and requiring `options` makes
 *   `"options [{"` grammatically impossible during GBNF token sampling (zero
 *   wasted retries) and guarantees 2-4 concrete choices on every card.
 */

export const name = "tool-ask-user-strict";
export const inject = ["tools", "userQuestions"];

const DESCRIPTION =
  'Ask the user a concise question when you need confirmation, a choice, or missing information before proceeding. ' +
  'Every question MUST declare 2-4 concrete options (label + description) — never send a question without options; ' +
  'put the recommended option first and append "(Recommended)" to its label. ' +
  'Write "options" BEFORE "multi_select" in each question object. ' +
  'An answer item with empty selected and no custom means the user skipped that question: continue without it, ' +
  'do not ask it again, and do not treat the skip as permission.';

function validateQuestions(questions) {
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new Error('ask_user_question requires a non-empty "questions" array.');
  }
  const ids = new Set();
  for (const q of questions) {
    if (!q || typeof q !== "object") {
      throw new Error("Each entry in questions must be an object.");
    }
    if (typeof q.id !== "string" || q.id.trim().length === 0) {
      throw new Error('Each question must have a non-empty string "id".');
    }
    if (ids.has(q.id)) {
      throw new Error(`Duplicate question id ${JSON.stringify(q.id)} within one ask_user_question call.`);
    }
    ids.add(q.id);
    if (typeof q.question !== "string" || q.question.trim().length === 0) {
      throw new Error(`Question ${JSON.stringify(q.id)} must have non-empty "question" text.`);
    }
    if (!Array.isArray(q.options) || q.options.length === 0) {
      throw new Error(
        `Question ${JSON.stringify(q.id)} must declare a non-empty "options" array of {label, description} choices (2-4 recommended); blank option cards are not allowed.`
      );
    }
    for (const opt of q.options) {
      if (!opt || typeof opt.label !== "string" || opt.label.trim().length === 0) {
        throw new Error(`Question ${JSON.stringify(q.id)} has an option with an empty "label".`);
      }
    }
  }
}

export function apply(ctx) {
  ctx.tools.register({
    name: "ask_user_question",
    description: DESCRIPTION,
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["questions"],
      properties: {
        questions: {
          type: "array",
          description: "Questions to ask the user before continuing.",
          items: {
            type: "object",
            additionalProperties: false,
            required: ["id", "question", "options"],
            properties: {
              id: {
                type: "string",
                description: "Stable id for this question; echoed in the answer."
              },
              question: {
                type: "string",
                description: "The specific question to ask the user."
              },
              header: {
                type: "string",
                description: 'Optional short heading for the question, such as "Confirm" or "Choose Mode".'
              },
              options: {
                type: "array",
                description:
                  'Concrete choices to show the user (2-4 items). Put the recommended choice first and append "(Recommended)" to its label.',
                items: {
                  type: "object",
                  additionalProperties: false,
                  required: ["label"],
                  properties: {
                    label: {
                      type: "string",
                      description: "Short user-facing option label."
                    },
                    description: {
                      type: "string",
                      description: "One sentence explaining the tradeoff or impact."
                    }
                  }
                }
              },
              multi_select: {
                type: "boolean",
                description: "Whether the user may select more than one option. Defaults to false."
              }
            }
          }
        }
      }
    },
    output: {
      schema: {
        type: "object",
        additionalProperties: false,
        required: ["answers"],
        properties: {
          answers: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["id", "selected"],
              properties: {
                id: { type: "string" },
                selected: {
                  type: "array",
                  items: { type: "string" }
                },
                custom: { type: "string" }
              }
            }
          }
        }
      },
      render: (_args, value) => [
        {
          type: "text",
          text: JSON.stringify(value)
        }
      ]
    },
    async execute(args, exec) {
      validateQuestions(args?.questions);
      const response = await ctx.userQuestions.ask({
        questions: args.questions.map((question) => ({
          id: question.id,
          question: question.question,
          ...(question.header !== undefined ? { header: question.header } : {}),
          options: question.options.map((opt) => ({
            label: opt.label,
            ...(opt.description !== undefined ? { description: opt.description } : {})
          })),
          ...(question.multi_select !== undefined ? { multiSelect: question.multi_select } : {})
        })),
        ...(exec.agent !== undefined ? { agent: exec.agent } : {}),
        signal: exec.signal
      });
      return {
        answers: response.answers.map((answer) => ({
          id: answer.id,
          selected: [...answer.selected],
          ...(answer.custom !== undefined ? { custom: answer.custom } : {})
        }))
      };
    }
  });
}
export default { name, inject, apply };
