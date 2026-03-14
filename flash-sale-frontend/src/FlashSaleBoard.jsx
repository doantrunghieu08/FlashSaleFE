import React, { useState, useEffect } from 'react';

const FlashSaleBoard = () => {
  // --- 1. QUẢN LÝ STATE ---
  const [products, setProducts] = useState([]); // Danh sách sản phẩm
  const [message, setMessage] = useState(null); // Thông báo xanh/đỏ
  const [loadingId, setLoadingId] = useState(null); // ID sản phẩm đang chờ API
  
  // State nâng cao:
  const [quantities, setQuantities] = useState({}); // Lưu số lượng đang chọn của từng món { productId: quantity }
  const [currentUserId, setCurrentUserId] = useState(1); // Giả lập User đang đăng nhập

  // --- 2. GỌI API LẤY DANH SÁCH SẢN PHẨM ---
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch('http://localhost:8080/api/flash-sale/product');
        const dataFromServer = await response.json();

        if (response.ok) {
          // Bóc tách đúng mảng data bên trong JSON trả về
          setProducts(dataFromServer.data);
        } else {
          setMessage({ type: 'error', text: 'Không thể tải danh sách sản phẩm!' });
        }
      } catch (error) {
        console.error("Lỗi fetch API:", error);
        setMessage({ type: 'error', text: 'Mất kết nối đến Server Backend!' });
      }
    };

    fetchProducts();
  }, []);

  // --- 3. HÀM ĐIỀU CHỈNH SỐ LƯỢNG MUA (+/-) ---
  const handleQuantityChange = (productId, delta, maxStock) => {
    setQuantities(prev => {
      const currentQty = prev[productId] || 1; 
      let newQty = currentQty + delta;
      
      // Logic chặn: Tối thiểu là 1, Tối đa là tồn kho hiện tại HOẶC bằng 2 (Luật Flash Sale)
      if (newQty < 1) newQty = 1;
      if (newQty > maxStock) newQty = maxStock;
      if (newQty > 2) newQty = 2; 

      return { ...prev, [productId]: newQty };
    });
  };

  // --- 4. HÀM XỬ LÝ ĐẶT HÀNG ---
  const handleBuyNow = async (productId) => {
    setLoadingId(productId);
    setMessage(null);

    // Lấy số lượng khách đang chọn (nếu chưa bấm +/- thì mặc định là 1)
    const quantityToBuy = quantities[productId] || 1;

    try {
      const response = await fetch('http://localhost:8080/api/flash-sale/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productID: productId,           // Viết hoa chữ D chuẩn Postman
          userID: Number(currentUserId),  // Lấy ID động từ ô Input
          quantity: quantityToBuy         // Lấy số lượng động từ nút +/-
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setMessage({ type: 'success', text: `🎉 Đặt thành công ${quantityToBuy} sản phẩm!` });
        
        // Trừ tồn kho hiển thị trên giao diện cho mượt
        setProducts(products.map(p =>
          p.id === productId ? { ...p, stock: p.stock - quantityToBuy } : p
        ));
      } else {
        setMessage({ type: 'error', text: data.message || 'Có lỗi xảy ra, vui lòng thử lại!' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Không thể kết nối đến máy chủ!' });
    } finally {
      setLoadingId(null);
    }
  };

  // --- 5. GIAO DIỆN (UI) ---
  return (
    <div style={{ padding: '20px', maxWidth: '600px', margin: 'auto', fontFamily: 'sans-serif' }}>
      
      <h2 style={{ textAlign: 'center', color: '#ff4500' }}>⚡ SĂN DEAL FLASH SALE ⚡</h2>

      {/* KHU VỰC TEST: Giả lập User ID */}
      <div style={{ marginBottom: '20px', padding: '15px', backgroundColor: '#f8f9fa', borderRadius: '8px', border: '1px solid #dee2e6' }}>
        <label style={{ fontWeight: 'bold', marginRight: '10px' }}>👤 Đang đăng nhập (User ID):</label>
        <input 
          type="number" 
          value={currentUserId}
          onChange={(e) => setCurrentUserId(e.target.value)} 
          min="1"
          style={{ width: '80px', padding: '5px', borderRadius: '4px', border: '1px solid #ccc' }}
        />
        <p style={{ margin: '8px 0 0 0', fontSize: '13px', color: '#6c757d' }}>
          * Mẹo: Mỗi User chỉ được mua 2 sản phẩm. Hãy đổi ID để test User mới!
        </p>
      </div>

      {/* KHU VỰC HIỂN THỊ THÔNG BÁO LỖI/THÀNH CÔNG */}
      {message && (
        <div style={{
          padding: '12px', marginBottom: '20px', textAlign: 'center', fontWeight: 'bold',
          backgroundColor: message.type === 'success' ? '#d4edda' : '#f8d7da',
          color: message.type === 'success' ? '#155724' : '#721c24',
          borderRadius: '5px', border: `1px solid ${message.type === 'success' ? '#c3e6cb' : '#f5c6cb'}`
        }}>
          {message.text}
        </div>
      )}

      {/* KHU VỰC DANH SÁCH SẢN PHẨM */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
        {products && products.length > 0 ? products.map((product) => (
          <div key={product.id} style={{ border: '1px solid #ddd', padding: '15px', borderRadius: '8px', backgroundColor: '#fff', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
            
            <h3 style={{ margin: '0 0 10px 0' }}>{product.name}</h3>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
              <span style={{ fontSize: '16px' }}>
                Giá Sale: <strong style={{ color: '#e53935', fontSize: '18px' }}>
                  {product.price ? product.price.toLocaleString() : 0}đ
                </strong>
              </span>
              <span style={{ fontSize: '16px' }}>
                Còn lại: <strong>{product.stock}</strong> cái
              </span>
            </div>

            {/* Bộ điều khiển Số lượng & Nút Mua */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
              
              {/* Nút Cộng Trừ */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', border: '1px solid #ccc', borderRadius: '4px', padding: '2px' }}>
                <button 
                  onClick={() => handleQuantityChange(product.id, -1, product.stock)}
                  disabled={product.stock === 0}
                  style={{ padding: '5px 12px', cursor: product.stock === 0 ? 'not-allowed' : 'pointer', border: 'none', background: 'transparent', fontWeight: 'bold' }}
                >-</button>
                
                <span style={{ fontWeight: 'bold', width: '30px', textAlign: 'center' }}>
                  {quantities[product.id] || 1}
                </span>
                
                <button 
                  onClick={() => handleQuantityChange(product.id, 1, product.stock)}
                  disabled={product.stock === 0}
                  style={{ padding: '5px 12px', cursor: product.stock === 0 ? 'not-allowed' : 'pointer', border: 'none', background: 'transparent', fontWeight: 'bold' }}
                >+</button>
              </div>

              {/* Nút Mua Ngay */}
              <button
                onClick={() => handleBuyNow(product.id)}
                disabled={product.stock === 0 || loadingId === product.id}
                style={{
                  flex: 1, padding: '12px 20px', fontWeight: 'bold', fontSize: '16px',
                  backgroundColor: product.stock === 0 ? '#e0e0e0' : (loadingId === product.id ? '#ff9800' : '#e53935'),
                  color: product.stock === 0 ? '#9e9e9e' : 'white', 
                  border: 'none', borderRadius: '5px',
                  cursor: product.stock === 0 ? 'not-allowed' : 'pointer',
                  transition: 'background-color 0.2s'
                }}
              >
                {product.stock === 0 ? 'Đã Bán Hết' : (loadingId === product.id ? 'Đang xử lý...' : 'Mua Ngay')}
              </button>
            </div>
            
          </div>
        )) : (
          <div style={{ textAlign: 'center', padding: '20px', color: '#666' }}>
            Đang tải dữ liệu sản phẩm...
          </div>
        )}
      </div>
    </div>
  );
};

export default FlashSaleBoard;