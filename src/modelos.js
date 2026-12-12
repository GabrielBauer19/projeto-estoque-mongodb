import mongoose from "mongoose";

const inteiro = (mensagem) => ({ validator: Number.isInteger, message: mensagem });

const componenteSchema = new mongoose.Schema(
  {
    nome: { type: String, trim: true, required: [true, "Informe o nome do componente."], maxlength: [120, "Nome grande demais."] },
    local: { type: String, trim: true, required: [true, "Informe onde o componente está (ex: Gaveta 76)."], maxlength: [80, "Local grande demais."] },
    categoria: { type: String, trim: true, default: "", maxlength: [60, "Categoria grande demais."] },
    descricao: { type: String, trim: true, default: "", maxlength: [300, "Observação grande demais."] },
    quantidade: {
      type: Number, default: 0, required: [true, "Informe a quantidade."],
      min: [0, "A quantidade não pode ficar negativa."],
      validate: inteiro("Quantidade deve ser um número inteiro ≥ 0."),
    },
    minimo: {
      type: Number, default: 0, required: [true, "Informe o estoque mínimo."],
      min: [0, "Estoque mínimo deve ser um número inteiro ≥ 0."],
      validate: inteiro("Estoque mínimo deve ser um número inteiro ≥ 0."),
    },
  },
  {
    collection: "componentes",
    versionKey: false,
    timestamps: { createdAt: "criado_em", updatedAt: "atualizado_em" },
    // A página usa "id" (texto) em vez de "_id"
    toJSON: { transform: (_doc, obj) => { obj.id = String(obj._id); delete obj._id; return obj; } },
  },
);

const usuarioSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    senhaHash: { type: String, required: true },
  },
  { collection: "usuarios", versionKey: false, timestamps: { createdAt: "criado_em", updatedAt: "atualizado_em" } },
);

export const Componente = mongoose.model("Componente", componenteSchema);
export const Usuario = mongoose.model("Usuario", usuarioSchema);
