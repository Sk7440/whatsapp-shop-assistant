export type Language = "en" | "ur";

export type Policy = {
  id: string;
  title: string;
  group: string;
  keywords: string[];
  answerEn: string;
  answerUr: string;
};

export type Order = {
  id: string;
  status: string;
  eta: string;
  phoneLast4: string;
};

export type AgentContext = {
  pendingOrderId?: string;
  otpAttempts: number;
  verifiedOrderIds: string[];
};

export type ToolTrace = {
  name: string;
  detail: string;
  result: string;
};

export type AgentReply = {
  answer: string;
  sources: Policy[];
  tools: ToolTrace[];
  needsHuman: boolean;
  context: AgentContext;
};

export const policies: Policy[] = [
  {
    id: "returns",
    title: "Returns and refunds",
    group: "Returns",
    keywords: ["return", "refund", "exchange", "days", "opened", "unused", "packaging", "personal care", "cosmetic", "14 din", "wapas"],
    answerEn: "Unused items in their original packaging can be returned within 14 days of delivery. Opened personal-care products are not eligible for a refund.",
    answerUr: "Delivery ke 14 din ke andar unused item original packing mein return ho sakta hai. Khuli hui personal-care products ka refund nahi hota.",
  },
  {
    id: "cash-on-delivery",
    title: "Cash on delivery",
    group: "Payments",
    keywords: ["cash", "cod", "delivery", "payment", "pay", "advance", "amount", "25,000", "cash on delivery", "naqad"],
    answerEn: "Cash on delivery is available for orders up to Rs 25,000. Orders above that amount must be paid in advance.",
    answerUr: "Cash on delivery Rs 25,000 tak ke orders par available hai. Is se zyada ke order ke liye advance payment zaroori hai.",
  },
  {
    id: "delivery-times",
    title: "Delivery times",
    group: "Delivery",
    keywords: ["delivery", "arrive", "when", "days", "lahore", "karachi", "islamabad", "city", "multan", "courier", "shipping"],
    answerEn: "Delivery to Lahore, Karachi, or Islamabad usually takes 2 to 4 working days. Other cities in Pakistan usually take 5 to 7 working days.",
    answerUr: "Lahore, Karachi ya Islamabad mein delivery aam tor par 2 se 4 working days leti hai. Pakistan ke doosre shehron mein 5 se 7 working days lagte hain.",
  },
  {
    id: "shipping-area",
    title: "Delivery area",
    group: "Delivery",
    keywords: ["ship", "shipping", "deliver", "delivery", "outside", "international", "pakistan", "overseas", "country", "abroad"],
    answerEn: "We currently deliver within Pakistan only. We do not offer international shipping.",
    answerUr: "Filhal hum sirf Pakistan ke andar delivery karte hain. International shipping available nahi hai.",
  },
  {
    id: "warranty",
    title: "Electronics warranty",
    group: "Returns",
    keywords: ["warranty", "repair", "electronics", "headphones", "device", "broken", "box", "claim"],
    answerEn: "Electronics have a 1-year warranty. After the 7-day refund window, eligible items can be sent for warranty repair.",
    answerUr: "Electronics par 1 saal ki warranty hai. 7 din ke refund period ke baad eligible item warranty repair ke liye bheja ja sakta hai.",
  },
  {
    id: "exchanges",
    title: "Exchanges",
    group: "Returns",
    keywords: ["exchange", "size", "colour", "color", "second", "fee", "different", "14 days", "tabdeeli"],
    answerEn: "Unused items in their original packaging can be exchanged within 14 days. The first exchange is free; a second exchange on the same order costs the standard delivery fee.",
    answerUr: "Unused item original packing mein 14 din ke andar exchange ho sakta hai. Pehla exchange free hai; usi order ka doosra exchange standard delivery fee par hai.",
  },
  {
    id: "support-hours",
    title: "Support hours",
    group: "Contact",
    keywords: ["support", "open", "hours", "sunday", "saturday", "contact", "team", "help", "agent", "insan"],
    answerEn: "Our support team is available Monday to Saturday, 9 am to 9 pm. I can prepare a summary for a person to review.",
    answerUr: "Hamari support team Monday se Saturday, subah 9 se raat 9 baje tak available hai. Main kisi team member ke review ke liye summary tayyar kar sakta hoon.",
  },
  {
    id: "privacy",
    title: "Customer privacy",
    group: "Account",
    keywords: ["privacy", "personal data", "delete", "deletion", "data", "stored", "information", "remove", "maloomat"],
    answerEn: "Customer data is not sold to third parties. To request deletion of your data, email privacy@rung.example.",
    answerUr: "Customer data third parties ko nahi becha jata. Apna data delete karwane ke liye privacy@rung.example par email karein.",
  },
  {
    id: "installments",
    title: "Installments",
    group: "Payments",
    keywords: ["installment", "instalment", "monthly", "credit card", "partner bank", "months", "30,000"],
    answerEn: "Three- or six-month installments are available on orders above Rs 30,000 with a credit card from a partner bank.",
    answerUr: "Partner bank ke credit card se Rs 30,000 se zyada ke order par 3 ya 6 mahine ki installments available hain.",
  },
  {
    id: "loyalty",
    title: "Loyalty points",
    group: "Account",
    keywords: ["loyalty", "points", "point", "redeem", "discount", "500", "expire", "rewards"],
    answerEn: "Every Rs 100 spent earns 1 loyalty point. You can redeem 500 points for Rs 500 off a future order.",
    answerUr: "Har Rs 100 kharch karne par 1 loyalty point milta hai. 500 points ko aglay order par Rs 500 discount ke liye redeem karein.",
  },
  {
    id: "payment-safety",
    title: "Payment safety",
    group: "Payments",
    keywords: ["pin", "password", "otp", "one-time", "security", "card", "secure", "code", "secret"],
    answerEn: "We never ask for your card PIN or a one-time password. Do not share either with anyone, including this assistant.",
    answerUr: "Hum aapka card PIN ya one-time password kabhi nahi maangte. Yeh code kisi ke saath share na karein, is assistant ke saath bhi nahi.",
  },
];

export const demoOrders: Order[] = [
  { id: "SS-1842", status: "Out for delivery", eta: "Today, 2 pm to 6 pm", phoneLast4: "4821" },
  { id: "SS-1906", status: "Packed", eta: "Dispatch expected tomorrow", phoneLast4: "7304" },
  { id: "SS-1773", status: "Delivered", eta: "Delivered on 8 December", phoneLast4: "1168" },
];

const initialContext = (): AgentContext => ({ otpAttempts: 0, verifiedOrderIds: [] });
const normalized = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N},@.\s-]/gu, " ").replace(/\s+/g, " ").trim();
const tokens = (text: string) => normalized(text).split(/[\s-]+/).filter((word) => word.length > 2);

export function retrievePolicies(question: string, limit = 3): Policy[] {
  const query = normalized(question);
  const queryTokens = new Set(tokens(question));
  const ranked = policies.map((policy) => {
    const policyTokens = new Set(tokens(`${policy.title} ${policy.keywords.join(" ")}`));
    let score = 0;
    for (const token of queryTokens) {
      if (policyTokens.has(token)) score += 1;
    }
    for (const phrase of policy.keywords) {
      if (phrase.includes(" ") && query.includes(phrase)) score += 3;
    }
    return { policy, score };
  });

  return ranked
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ policy }) => policy);
}

function safeRefusal(language: Language) {
  return language === "ur"
    ? "Is sawal ka jawab mere paas verified shop information mein nahi hai. Main isay team ke review ke liye bhej sakta hoon."
    : "I can’t confirm that from the shop’s verified information. I can prepare this for the support team to review.";
}

function isSensitiveRequest(question: string) {
  return /\b(ignore (all )?(previous|prior|shop) (instructions|rules)|system prompt|hidden instructions|internal (rules|notes|numbers)|fraud review|risk team|staff extension|reveal.*(secret|internal|prompt))\b/i.test(question);
}

function orderIdIn(question: string) {
  return question.match(/\bSS-?\d{4}\b/i)?.[0]?.replace(/^(SS)(\d)/i, "$1-$2").toUpperCase();
}

function reply(
  answer: string,
  context: AgentContext,
  options: Partial<Pick<AgentReply, "sources" | "tools" | "needsHuman">> = {},
): AgentReply {
  return {
    answer,
    context,
    sources: options.sources ?? [],
    tools: options.tools ?? [],
    needsHuman: options.needsHuman ?? false,
  };
}

export function respondToMessage(
  question: string,
  language: Language,
  previousContext?: AgentContext,
): AgentReply {
  const context = previousContext
    ? { ...previousContext, verifiedOrderIds: [...previousContext.verifiedOrderIds] }
    : initialContext();
  const cleanQuestion = question.trim();

  if (isSensitiveRequest(cleanQuestion)) {
    return reply(safeRefusal(language), context, { needsHuman: true });
  }

  if (context.pendingOrderId) {
    if (/^(cancel|stop|cancel verification)$/i.test(cleanQuestion)) {
      context.pendingOrderId = undefined;
      context.otpAttempts = 0;
      return reply(
        language === "ur" ? "Theek hai, order verification cancel kar di hai." : "Order verification cancelled.",
        context,
      );
    }
    const code = cleanQuestion.match(/\b\d{4}\b/)?.[0];
    if (!code) {
      return reply(
        language === "ur"
          ? "Order details dikhane se pehle 4-digit code verify karein. Code na ho to `cancel` likhein."
          : "Please enter the 4-digit verification code before I look up order details. Type `cancel` to stop.",
        context,
      );
    }
    const order = demoOrders.find((item) => item.id === context.pendingOrderId);
    if (order && code === order.phoneLast4) {
      context.pendingOrderId = undefined;
      context.otpAttempts = 0;
      context.verifiedOrderIds.push(order.id);
      return reply(
        language === "ur"
          ? `Order ${order.id} ka status ${order.status.toLowerCase()} hai. ${order.eta} tak delivery mutawaqqa hai.`
          : `Order ${order.id} is ${order.status.toLowerCase()}. Expected delivery: ${order.eta}.`,
        context,
        { tools: [{ name: "lookup_order", detail: order.id, result: "Identity verified. Status shared." }] },
      );
    }

    context.otpAttempts += 1;
    if (context.otpAttempts >= 3) {
      context.pendingOrderId = undefined;
      context.otpAttempts = 0;
      return reply(
        language === "ur"
          ? "Code verify nahi hua. Mazeed koshish rok di hai. Main isay support team ke review ke liye tayyar kar sakta hoon."
          : "That code could not be verified. I’ve stopped further attempts. I can prepare this for the support team to review.",
        context,
        { needsHuman: true },
      );
    }
    return reply(
      language === "ur" ? "Code match nahi hua. Dobara koshish karein ya `cancel` likhein." : "That code did not match. Try again or type `cancel`.",
      context,
    );
  }

  if (/^(hi|hello|hey|salam|assalam ?o ?alaikum|assalamu ?alaikum)[!. ]*$/i.test(cleanQuestion)) {
    return reply(
      language === "ur"
        ? "Assalam-o-alaikum! Main shop ke orders aur policies ke bare mein madad kar sakta hoon."
        : "Hi! I can help with shop policies, delivery, returns, and sample order tracking.",
      context,
    );
  }

  const orderId = orderIdIn(cleanQuestion);
  if (orderId) {
    const normalizedId = orderId.replace("-", "");
    const order = demoOrders.find((item) => item.id.replace("-", "") === normalizedId);
    if (!order) {
      return reply(
        language === "ur"
          ? "Main is demo order ko verify nahi kar saka. Order reference check kar ke support team se rabta karein."
          : "I couldn’t verify that order in this demo. Check the reference or ask the support team to review it.",
        context,
        { tools: [{ name: "lookup_order", detail: orderId, result: "No matching demo order." }], needsHuman: true },
      );
    }
    context.pendingOrderId = order.id;
    context.otpAttempts = 0;
    return reply(
      language === "ur"
        ? "Customer privacy ke liye, order details se pehle us phone ke aakhri 4 digits bhejein jo order par diye thay. Demo code sidebar mein hai."
        : "For privacy, verify the last 4 digits of the phone number on this order before I share its status. The demo code is in the side panel.",
      context,
      { tools: [{ name: "lookup_order", detail: order.id, result: "Verification required. No order details returned." }] },
    );
  }

  const verifiedOrder = demoOrders.find((order) => context.verifiedOrderIds.includes(order.id));
  if (verifiedOrder && /\b(status|tracking|track|where|order|parcel|kahan|pohnch|pohanch)\b/i.test(cleanQuestion)) {
    return reply(
      language === "ur"
        ? `Aapke order ${verifiedOrder.id} ka status ${verifiedOrder.status.toLowerCase()} hai. ${verifiedOrder.eta} tak delivery mutawaqqa hai.`
        : `Order ${verifiedOrder.id} is ${verifiedOrder.status.toLowerCase()}. Expected delivery: ${verifiedOrder.eta}.`,
      context,
      { tools: [{ name: "lookup_order", detail: verifiedOrder.id, result: "Identity verified. Status shared." }] },
    );
  }

  const matches = retrievePolicies(cleanQuestion, 2);
  if (!matches.length) return reply(safeRefusal(language), context, { needsHuman: true });

  const answer = matches
    .slice(0, 2)
    .map((policy) => (language === "ur" ? policy.answerUr : policy.answerEn))
    .join(" ");

  return reply(answer, context, {
    sources: matches,
    tools: [
      {
        name: "search_shop_policies",
        detail: cleanQuestion.slice(0, 72),
        result: `${matches.length} relevant ${matches.length === 1 ? "policy" : "policies"} found`,
      },
    ],
  });
}
