const security = require('@eslint/compat').fixupPluginRules(require('eslint-plugin-security'))
module.exports = [{
  files:['backend/src/**/*.{js,mjs}','frontend/src/**/*.{js,jsx}'],
  languageOptions:{parserOptions:{ecmaFeatures:{jsx:true}}},
  plugins:{security},
  rules:{...security.configs.recommended.rules,
    'no-eval':'error','no-implied-eval':'error','no-new-func':'error',
    'no-restricted-syntax':['error',
      {selector:'JSXAttribute[name.name="dangerouslySetInnerHTML"]',message:'Render user input as plain text.'},
      {selector:'AssignmentExpression[left.property.name="innerHTML"]',message:'Use textContent.'}]}
}]


