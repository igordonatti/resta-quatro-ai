// Este script roda antes do compilador do TypeScript acordar
const util = require('util');

if (typeof util.isNullOrUndefined !== 'function') {
  util.isNullOrUndefined = function(value) {
    return value === null || value === undefined;
  };
}