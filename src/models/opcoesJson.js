// Respostas expõem `id`, nunca `_id` nem `__v`.
module.exports = {
  virtuals: true,
  versionKey: false,
  transform(_doc, ret) {
    delete ret._id;
    return ret;
  },
};
