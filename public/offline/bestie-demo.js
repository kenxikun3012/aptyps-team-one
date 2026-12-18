/** @param {{role: string, content: string}[]} messages */
export function demoReply(messages) {
  const input = messages.at(-1)?.content ?? "";
  const my = /[\u1000-\u109f]/u.test(input);
  if (/suicid|kill myself|self.harm|သတ်သေ|ကိုယ့်ကိုယ်ကို.*သတ်/i.test(input))
    return my
      ? "ဒီလိုခံစားနေရတာ တကယ်ခက်ခဲမှာပဲနော်။ အခု အန္တရာယ်ရှိနေရင် အနီးက ယုံကြည်ရသူတစ်ယောက်ကို ချက်ချင်းခေါ်ပြီး နီးစပ်ရာ အရေးပေါ်အကူအညီ ရယူပါ။ အခု လုံခြုံတဲ့နေရာမှာ ရှိနေသလား။"
      : "I'm sorry things feel this difficult. If you might hurt yourself or are in immediate danger, please reach a trusted person nearby and local emergency services now. Are you somewhere safe?";
  if (/business|sell|market|weav|knit|handmade|စီးပွား|ရောင်း|ရက်ကန်း/i.test(input))
    return my
      ? "အဲဒီအရည်အချင်းကနေ စလုပ်လို့ရတယ်နော်။ ပထမဆုံး ဖောက်သည် ၃ ယောက်ကို မေးကြည့်၊ ကုန်ကျစရိတ်တွက်ပြီး နမူနာလေးတစ်ခု စမ်းရောင်းကြည့်ရအောင်။ Academy မှာ Digital Marketing အခြေခံ နမူနာသင်တန်းကို ကြည့်နိုင်တယ်။ ဘာပစ္စည်းလေး ရောင်းချင်တာလဲ။"
      : "That's a skill worth exploring! Try asking three potential customers what they need, calculating your costs, and testing one small offer. The Academy shows a sample Digital Marketing for Beginners course. What would you like to sell first?";
  if (/learn|career|skill|strength|goal|course|job|သင်ယူ|အလုပ်|ရည်မှန်း/i.test(input))
    return my
      ? "အတူတူစဉ်းစားကြမယ်နော်။ ကိုယ်လုပ်ရတာ ပျော်တဲ့အရာ၊ တတ်ထားတဲ့အရာနဲ့ တိုးတက်ချင်တဲ့အရာ တစ်ခုစီ ရေးကြည့်ပါ။ Academy မှာ Digital Marketing အခြေခံ နမူနာသင်တန်း ရှိတယ်။ ဘယ်ကနေ စချင်လဲ။"
      : "Let's start with what you enjoy, what people ask you for help with, and what you'd like to learn. Pick one small weekly goal. You can explore the Academy or your portfolio. Which skill feels most interesting to you?";
  if (/sad|stress|difficult|listen|lonely|tired|anxious|စိတ်|ပင်ပန်း/i.test(input))
    return my
      ? "ဒီနေ့ ခက်ခဲနေတာကို ပြောပြပေးလို့ ကျေးဇူးတင်ပါတယ်နော်။ အကုန်ချက်ချင်း ဖြေရှင်းစရာမလိုပါဘူး။ နားထောင်ပေးရမလား၊ အကြံဉာဏ် အတူတူစဉ်းစားကြမလား။"
      : "That sounds like a lot to carry. You don't have to solve everything at once. Do you want me to just listen, or would you like to think through a next step together?";
  return my
    ? "ဟေး၊ ပြောပြလို့ရတယ်နော် 💙 ဒီအကြောင်းကို နည်းနည်းပိုပြောပြချင်လား။ အခု ဘာအကူအညီ လိုချင်လဲ။"
    : messages.length > 1
      ? "Thanks for sharing a little more, bestie. What matters most to you about this, and what would a helpful next step look like?"
      : "Hey bestie! 💙 I'm here to chat, brainstorm or help you plan a next step. What's on your mind today?";
}
