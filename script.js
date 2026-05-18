(() => {
  const CART_KEY = 'realfood_cart_v1'
  const USERS_KEY = 'realfood_users_v1'
  const SESSION_KEY = 'realfood_session_v1'
  const RATINGS_KEY = 'realfood_ratings_v1'
  let cart = []

  const q = sel => document.querySelector(sel)
  const qa = sel => Array.from(document.querySelectorAll(sel))

  function loadCart(){
    try{cart = JSON.parse(localStorage.getItem(CART_KEY))||[]}catch(e){cart=[]}
  }
  function saveCart(){localStorage.setItem(CART_KEY, JSON.stringify(cart))}

  function format(n){return Number(n).toFixed(2)}

  function updateCartCount(){
    const count = cart.reduce((s,i)=>s+i.qty,0)
    const el = q('#cart-count')
    if(el) el.textContent = count
  }

  function getUsers(){
    try{return JSON.parse(localStorage.getItem(USERS_KEY))||[]}catch(e){return[]}
  }
  function saveUser(user){
    const users = getUsers(); users.push(user); localStorage.setItem(USERS_KEY, JSON.stringify(users))
  }
  function setSession(email){ localStorage.setItem(SESSION_KEY, JSON.stringify({email})) }
  function clearSession(){ localStorage.removeItem(SESSION_KEY) }
  function getSession(){ try{return JSON.parse(localStorage.getItem(SESSION_KEY))||null}catch(e){return null} }

  function getRatings(){ try{return JSON.parse(localStorage.getItem(RATINGS_KEY))||{}}catch(e){return{}} }
  function saveRatings(r){ localStorage.setItem(RATINGS_KEY, JSON.stringify(r)) }
  function calculateRatingFor(id){ const r = getRatings(); const arr = r[id]||[]; if(!arr.length) return {avg:0,count:0}; const sum = arr.reduce((s,x)=>s+x.rating,0); return {avg:sum/arr.length,count:arr.length} }
  function userHasRated(id,email){ const r=getRatings(); const arr=r[id]||[]; return arr.some(x=>x.user===email) }

  function renderCart(){
    const container = q('#cart-items')
    const totalEl = q('#cart-total')
    container.innerHTML = ''
    if(!cart.length){container.innerHTML = '<p>Your cart is empty.</p>'; totalEl.textContent='0.00'; updateCartCount(); return}
    let total = 0
    cart.forEach(item=>{
      total += item.price * item.qty
      const node = document.createElement('div')
      node.className = 'cart-item'
      node.innerHTML = `
        <img src="${item.img}" alt="${item.name}">
        <div class="meta">
          <div><strong>${item.name}</strong></div>
          <div>$${format(item.price)} × <input class="qty-input" type="number" min="1" value="${item.qty}" data-id="${item.id}"></div>
        </div>
        <div>
          <div>$${format(item.price * item.qty)}</div>
          <button class="btn remove-item" data-id="${item.id}">Remove</button>
        </div>
      `
      container.appendChild(node)
    })
    totalEl.textContent = format(total)
    updateCartCount()
  }

  function addToCartFromElement(el){
    const parent = el.closest('.menu-item')
    const id = parent.dataset.id
    const name = parent.dataset.name
    const price = parseFloat(parent.dataset.price)
    const img = parent.dataset.img
    const existing = cart.find(i=>i.id===id)
    if(existing) existing.qty += 1
    else cart.push({id,name,price,img,qty:1})
    saveCart(); renderCart(); openCart()
  }

  // render ratings in the menu
  function renderRatings(){
    const ratingEls = qa('.rating')
    ratingEls.forEach(rEl=>{
      const id = rEl.dataset.id
      const info = calculateRatingFor(id)
      const countEl = rEl.querySelector('.rating-count-num')
      if(countEl) countEl.textContent = info.count
      const stars = rEl.querySelectorAll('.stars button')
      // compute average to highlight
      const avg = info.avg
      stars.forEach((b,idx)=>{
        const v = idx+1
        if(v <= Math.round(avg)) b.classList.add('active'); else b.classList.remove('active')
      })
    })
  }

  function openCart(){
    const sidebar = q('#cart-sidebar')
    sidebar.classList.add('open')
    sidebar.setAttribute('aria-hidden','false')
  }
  function closeCart(){
    const sidebar = q('#cart-sidebar')
    sidebar.classList.remove('open')
    sidebar.setAttribute('aria-hidden','true')
  }

  document.addEventListener('click', e => {
    if(e.target.matches('.add-to-cart')){
      addToCartFromElement(e.target)
    }
    if(e.target.matches('#cart-link')){
      e.preventDefault(); openCart()
    }
    if(e.target.matches('#close-cart')){
      closeCart()
    }
    if(e.target.matches('.remove-item')){
      const id = e.target.dataset.id
      cart = cart.filter(i=>i.id!==id)
      saveCart(); renderCart()
    }
    // login link opens modal
    if(e.target.matches('#login-link')){ e.preventDefault(); q('#login-modal').classList.add('open'); q('#login-modal').setAttribute('aria-hidden','false') }
    if(e.target.matches('#close-login')){ q('#login-modal').classList.remove('open'); q('#login-modal').setAttribute('aria-hidden','true') }
    // rating click
    if(e.target.closest('.stars') && e.target.matches('button')){
      const btn = e.target; const id = btn.parentElement.dataset.id; const val = parseInt(btn.dataset.value,10)
      const session = getSession()
      if(!session){ // prompt login
        q('#login-modal').classList.add('open'); q('#login-modal').setAttribute('aria-hidden','false'); return
      }
      const email = session.email
      const ratings = getRatings()
      ratings[id] = ratings[id] || []
      // if user already rated, update
      const existing = ratings[id].find(x=>x.user===email)
      if(existing) existing.rating = val
      else ratings[id].push({user:email,rating:val})
      saveRatings(ratings); renderRatings()
    }
  })

  document.addEventListener('input', e => {
    if(e.target.matches('.qty-input')){
      const id = e.target.dataset.id
      const val = Math.max(1, parseInt(e.target.value)||1)
      const item = cart.find(i=>i.id===id)
      if(item){item.qty = val; saveCart(); renderCart()}
    }
  })

  // login form handling
  const loginForm = q('#login-form')
  if(loginForm){
    loginForm.addEventListener('submit', e=>{
      e.preventDefault()
      const fm = new FormData(loginForm)
      const email = fm.get('email')
      const pass = fm.get('password')
      const users = getUsers()
      const user = users.find(u=>u.email===email && u.password===pass)
      if(user){ setSession(email); alert('Logged in as '+email); q('#login-modal').classList.remove('open'); q('#login-modal').setAttribute('aria-hidden','true'); renderRatings() }
      else alert('Invalid credentials. Or create an account first.')
    })
  }

  // expose simple logout for future use
  window.realFoodAuth = {
    register(email,password){ const users = getUsers(); if(users.find(u=>u.email===email)) return false; saveUser({email,password}); setSession(email); return true },
    logout(){ clearSession(); alert('Logged out'); }
  }

  // clear cart on successful checkout callback (checkout page will remove key)
  window.addEventListener('storage', e => {
    if(e.key===CART_KEY) loadCart(), renderCart()
  })

  // initialize
  loadCart(); renderCart(); renderRatings()

})();
