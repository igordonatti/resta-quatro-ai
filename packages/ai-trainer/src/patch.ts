import * as util from "util";

// 🚨 WORKAROUND: Injeta a função removida no Node 23+ para evitar a quebra do TensorFlow
if (typeof (util as any).isNullOrUndefined !== "function") {
  (util as any).isNullOrUndefined = function (value: any) {
    return value === null || value === undefined;
  };
}
