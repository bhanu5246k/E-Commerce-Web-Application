const $ = id => document.getElementById(id);
const API = "/api";
let token = localStorage.getItem("shopnest_token");
let user = JSON.parse(localStorage.getItem("shopnest_user") || "null");
let products = [], cart = JSON.parse(localStorage.getItem("shopnest_cart") || "[]");
let editingProductId = null, registerMode = false;

function esc(s="") { return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function money(n) { return new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(Number(n)); }
async function api(path, opts={}) {
  const r = await fetch(API+path,{...opts,headers:{"Content-Type":"application/json",...(token?{Authorization:`Bearer ${token}`}:{})}});
  const data = await r.json().catch(()=>({}));
  if (!r.ok) throw new Error(data.message || "Request failed.");
  return data;
}
function toast(msg) { $("toast").textContent=msg; $("toast").classList.add("show"); clearTimeout(toast.t); toast.t=setTimeout(()=>$("toast").classList.remove("show"),2400); }
function showOverlay(id) { $(id).classList.remove("hidden"); }
function closeOverlay(id) { $(id).classList.add("hidden"); }
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>closeOverlay(b.dataset.close)));
document.querySelectorAll(".overlay").forEach(o=>o.addEventListener("click",e=>{if(e.target===o)closeOverlay(o.id)}));
document.addEventListener("keydown",e=>{if(e.key==="Escape")document.querySelectorAll(".overlay").forEach(o=>o.classList.add("hidden"))});

async function loadProducts() {
  try {
    products = await api("/products");
    const categories = [...new Set(products.map(p=>p.category))].sort();
    $("categoryFilter").innerHTML = '<option value="all">All categories</option>'+categories.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join("");
    renderProducts();
    if (user?.role==="admin") renderAdminProducts();
  } catch(e) { toast(e.message); }
}
function renderProducts() {
  const q=$("searchProducts").value.toLowerCase(), cat=$("categoryFilter").value;
  const list=products.filter(p=>(cat==="all"||p.category===cat)&&(`${p.name} ${p.description} ${p.category}`.toLowerCase().includes(q)));
  $("productGrid").innerHTML=list.map(p=>`
    <article class="product-card"><div class="product-image"><img src="${esc(p.image_url||"https://images.unsplash.com/photo-1490312278390-ab64016e0aa9?w=600")}" alt="${esc(p.name)}" onerror="this.src='https://images.unsplash.com/photo-1490312278390-ab64016e0aa9?w=600'"><span class="stock-tag">${p.stock>0?`${p.stock} IN STOCK`:"SOLD OUT"}</span></div>
    <div class="product-info"><span class="product-category">${esc(p.category)}</span><h3>${esc(p.name)}</h3><p class="product-description">${esc(p.description||"")}</p><div class="product-bottom"><span class="price">${money(p.price)}</span><button class="add-button" data-add="${p.id}" ${p.stock<1?"disabled":""}>${p.stock<1?"Unavailable":"＋ Add to bag"}</button></div></div></article>`).join("") || '<div class="empty-message">No products match your search.</div>';
}
$("searchProducts").addEventListener("input",renderProducts);
$("categoryFilter").addEventListener("change",renderProducts);
$("shopNow").addEventListener("click",()=>$("shopView").scrollIntoView({behavior:"smooth"}));
$("productGrid").addEventListener("click",e=>{
  const b=e.target.closest("[data-add]"); if(!b)return;
  const id=Number(b.dataset.add), item=cart.find(x=>x.product_id===id), p=products.find(x=>x.id===id);
  if(!p||p.stock<1)return;
  if(item) { if(item.quantity>=p.stock)return toast("No more stock available."); item.quantity++; }
  else cart.push({product_id:id,quantity:1});
  saveCart(); toast("Added to your bag.");
});
function saveCart(){localStorage.setItem("shopnest_cart",JSON.stringify(cart));renderCartCount();}
function renderCartCount(){$("cartCount").textContent=cart.reduce((s,x)=>s+x.quantity,0);}
function renderCart(){
  cart=cart.filter(i=>products.some(p=>p.id===i.product_id));
  $("cartItems").innerHTML=cart.length?cart.map(i=>{
    const p=products.find(x=>x.id===i.product_id); if(!p)return "";
    return `<div class="cart-line"><img src="${esc(p.image_url||"")}" alt=""><div class="cart-line-info"><b>${esc(p.name)}</b><small>${money(p.price)} each</small></div><div class="qty-controls"><button data-qty="${p.id}" data-delta="-1">−</button><span>${i.quantity}</span><button data-qty="${p.id}" data-delta="1">+</button></div><button class="remove-item" data-remove="${p.id}">×</button></div>`;
  }).join(""):'<div class="empty-message">Your bag is empty. Find something you love.</div>';
  const total=cart.reduce((sum,i)=>sum+Number(products.find(p=>p.id===i.product_id)?.price||0)*i.quantity,0);
  $("cartTotal").textContent=money(total); $("checkoutBtn").disabled=!cart.length; saveCart();
}
$("cartButton").addEventListener("click",()=>{renderCart();showOverlay("cartOverlay")});
$("cartItems").addEventListener("click",e=>{
  const q=e.target.closest("[data-qty]"),r=e.target.closest("[data-remove]");
  if(q){const item=cart.find(i=>i.product_id===Number(q.dataset.qty));const p=products.find(x=>x.id===item.product_id);item.quantity=Math.max(0,Math.min(p.stock,item.quantity+Number(q.dataset.delta)));if(!item.quantity)cart=cart.filter(i=>i!==item);}
  if(r)cart=cart.filter(i=>i.product_id!==Number(r.dataset.remove));
  renderCart();
});
$("checkoutBtn").addEventListener("click",()=>{
  if(!user){closeOverlay("cartOverlay");openAuth(false);return;}
  closeOverlay("cartOverlay");showOverlay("checkoutOverlay");
});
$("checkoutForm").addEventListener("submit",async e=>{
  e.preventDefault();$("checkoutError").textContent="";
  try{
    const result=await api("/orders",{method:"POST",body:JSON.stringify({items:cart,shipping_address:$("shippingAddress").value.trim()})});
    cart=[];saveCart();closeOverlay("checkoutOverlay");$("checkoutForm").reset();await loadProducts();toast(`Order #${result.order_id} placed!`);showView("orders");await loadMyOrders();
  }catch(err){$("checkoutError").textContent=err.message;await loadProducts();}
});

function openAuth(register=false){
  registerMode=register;$("authNameLabel").classList.toggle("hidden",!register);$("authName").required=register;
  $("authTitle").textContent=register?"Create your account.":"Good to see you.";
  $("authSubtitle").textContent=register?"Create an account to place and track orders.":"Sign in to continue shopping.";
  $("authSubmit").textContent=register?"Create account":"Sign in";
  $("authSwitch").innerHTML=register?'Already registered? <button id="toggleAuth">Sign in</button>':'New here? <button id="toggleAuth">Create an account</button>';
  $("toggleAuth").onclick=()=>openAuth(!register);$("authError").textContent="";showOverlay("authOverlay");
}
$("accountButton").addEventListener("click",()=>user?logout():openAuth(false));
$("authForm").addEventListener("submit",async e=>{
  e.preventDefault();$("authError").textContent="";
  const body={email:$("authEmail").value.trim(),password:$("authPassword").value};
  if(registerMode)body.name=$("authName").value.trim();
  try{
    const r=await api(`/auth/${registerMode?"register":"login"}`,{method:"POST",body:JSON.stringify(body)});
    token=r.token;user=r.user;localStorage.setItem("shopnest_token",token);localStorage.setItem("shopnest_user",JSON.stringify(user));
    closeOverlay("authOverlay");updateHeader();await loadProducts();toast(`Welcome, ${user.name.split(" ")[0]}!`);
    if(user.role==="admin")showView("admin");
  }catch(err){$("authError").textContent=err.message;}
});
function logout(){
  token=null;user=null;localStorage.removeItem("shopnest_token");localStorage.removeItem("shopnest_user");
  updateHeader();showView("shop");toast("You have signed out.");
}
function updateHeader(){
  $("accountButton").textContent=user?`Hi, ${user.name.split(" ")[0]} · Sign out`:"Sign in";
  document.querySelectorAll(".admin-only").forEach(x=>x.classList.toggle("hidden",user?.role!=="admin"));
  document.querySelector('[data-view="orders"]').classList.toggle("hidden",!user);
}
function showView(view){
  ["shop","orders","admin"].forEach(v=>$(`${v}View`).classList.toggle("hidden",v!==view));
  document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
  if(view==="orders"&&!user){openAuth(false);return;}
  if(view==="admin"&&user?.role!=="admin"){showView("shop");return;}
  if(view==="orders")loadMyOrders();if(view==="admin")loadAdminOrders();
  window.scrollTo({top:0,behavior:"smooth"});
}
document.querySelectorAll(".nav-link").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));

async function loadMyOrders(){
  try{
    const orders=await api("/orders/my");
    $("ordersList").innerHTML=orders.length?orders.map(o=>`<article class="order-card"><div class="order-top"><b>Order #${o.id}</b><span class="order-status">${esc(o.status)}</span></div><small>${new Date(o.created_at).toLocaleString()} · ${money(o.total_amount)}</small><div class="order-items">${o.items.map(i=>`${esc(i.product_name)} × ${i.quantity} — ${money(i.unit_price*i.quantity)}`).join("<br>")}<br><br>Deliver to: ${esc(o.shipping_address)}</div></article>`).join(""):'<div class="empty-message">You have not placed an order yet.</div>';
  }catch(e){$("ordersList").innerHTML=`<p class="error">${esc(e.message)}</p>`;}
}
async function loadAdminOrders(){
  if(user?.role!=="admin")return;
  try{
    const orders=await api("/orders");
    $("adminOrders").innerHTML=orders.length?orders.map(o=>`<div class="admin-row"><div class="grow"><b>Order #${o.id} · ${esc(o.customer_name)}</b><br><small>${esc(o.customer_email)} · ${money(o.total_amount)}</small></div><select data-order-status="${o.id}">${["placed","processing","shipped","delivered","cancelled"].map(s=>`<option ${s===o.status?"selected":""}>${s}</option>`).join("")}</select></div>`).join(""):'<p class="muted">No orders yet.</p>';
  }catch(e){$("adminOrders").innerHTML=`<p class="error">${esc(e.message)}</p>`;}
}
$("adminOrders").addEventListener("change",async e=>{
  const s=e.target.closest("[data-order-status]");if(!s)return;
  try{await api(`/orders/${s.dataset.orderStatus}/status`,{method:"PATCH",body:JSON.stringify({status:s.value})});toast("Order status updated.");}
  catch(err){toast(err.message);}
});
function renderAdminProducts(){
  $("adminProducts").innerHTML=products.map(p=>`<div class="admin-row"><img src="${esc(p.image_url||"")}" alt=""><div class="grow"><b>${esc(p.name)}</b><br><small>${money(p.price)} · ${p.stock} in stock</small></div><button data-edit-product="${p.id}">Edit</button><button data-delete-product="${p.id}">Remove</button></div>`).join("")||'<p class="muted">No products available.</p>';
}
$("adminProducts").addEventListener("click",e=>{
  const edit=e.target.closest("[data-edit-product]"),del=e.target.closest("[data-delete-product]");
  if(edit){const p=products.find(x=>x.id===Number(edit.dataset.editProduct));openProductModal(p);}
  if(del)removeProduct(Number(del.dataset.deleteProduct));
});
function openProductModal(p=null){
  editingProductId=p?.id||null;$("productModalTitle").textContent=p?"Edit product.":"Add a product.";
  $("pName").value=p?.name||"";$("pDescription").value=p?.description||"";$("pCategory").value=p?.category||"General";
  $("pPrice").value=p?.price??"";$("pImage").value=p?.image_url||"";$("pStock").value=p?.stock??0;
  $("productError").textContent="";showOverlay("productOverlay");
}
$("newProductBtn").addEventListener("click",()=>openProductModal());
$("productForm").addEventListener("submit",async e=>{
  e.preventDefault();$("productError").textContent="";
  const body={name:$("pName").value.trim(),description:$("pDescription").value,category:$("pCategory").value.trim()||"General",price:Number($("pPrice").value),image_url:$("pImage").value,stock:Number($("pStock").value)};
  try{await api(`/products${editingProductId?`/${editingProductId}`:""}`,{method:editingProductId?"PUT":"POST",body:JSON.stringify(body)});closeOverlay("productOverlay");await loadProducts();toast("Product saved.");}
  catch(err){$("productError").textContent=err.message;}
});
async function removeProduct(id){
  if(!confirm("Remove this product from the catalog?"))return;
  try{await api(`/products/${id}`,{method:"DELETE"});await loadProducts();toast("Product removed.");}
  catch(e){toast(e.message);}
}

async function init(){
  updateHeader();renderCartCount();await loadProducts();
  if(token){
    try{user=await api("/auth/me");localStorage.setItem("shopnest_user",JSON.stringify(user));updateHeader();}
    catch{token=null;localStorage.removeItem("shopnest_token");localStorage.removeItem("shopnest_user");updateHeader();}
  }
}
init();
