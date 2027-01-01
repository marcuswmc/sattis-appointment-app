interface Customer {
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
}

// Minúsculas e sem acentos: "João" e "joao" são equivalentes
const normalizeText = (value: string) =>
  value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Só os dígitos, sem o indicativo de Portugal (+351, 00351 ou 351 + 9 dígitos)
const normalizePhone = (value: string) => {
  const compact = value.replace(/[^\d+]/g, "");
  const digits = compact.replace(/\D/g, "");
  return (
    compact.replace(/^(?:(?:\+|00)351|351(?=\d{9}$))/, "").replace(/\D/g, "") ||
    digits
  );
};

/** Indica se o cliente corresponde à pesquisa por nome, email ou telefone. */
export function matchesCustomer(customer: Customer, search: string): boolean {
  const terms = normalizeText(search).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;

  const text = normalizeText(
    `${customer.customerName ?? ""} ${customer.customerEmail ?? ""}`
  );
  if (terms.every((term) => text.includes(term))) return true;

  // Só compara com o telefone se a pesquisa parecer um número
  if (!/^[\d\s+().-]*\d[\d\s+().-]*$/.test(search)) return false;
  return normalizePhone(customer.customerPhone ?? "").includes(
    normalizePhone(search)
  );
}
