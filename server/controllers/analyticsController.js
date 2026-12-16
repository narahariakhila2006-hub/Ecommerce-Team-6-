import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import StockLog from '../models/StockLog.js';

// @desc    Dashboard overview KPIs and recent chart data
// @route   GET /api/analytics/overview
// @access  Admin, Seller
export const getOverview = async (req, res, next) => {
  try {
    const isSeller = req.user.role === 'seller';
    const productQuery = isSeller ? { seller: req.user._id } : {};
    const orderQuery = isSeller
      ? { 'items.seller': req.user._id, orderStatus: { $ne: 'cancelled' } }
      : { orderStatus: { $ne: 'cancelled' } };

    const [products, orders, totalUsers, totalSellers, totalDeliveryPartners] = await Promise.all([
      Product.find(productQuery).select('name stock reorderPoint price'),
      Order.find(orderQuery).select('totalAmount items orderStatus paymentStatus createdAt'),
      isSeller ? Promise.resolve(0) : User.countDocuments({ role: 'user' }),
      isSeller ? Promise.resolve(0) : User.countDocuments({ role: 'seller' }),
      isSeller ? Promise.resolve(0) : User.countDocuments({ role: 'delivery' })
    ]);

    let totalRevenue = 0;
    const statusBreakdown = {};
    const dailyMap = {};

    orders.forEach((order) => {
      statusBreakdown[order.orderStatus] = (statusBreakdown[order.orderStatus] || 0) + 1;

      let orderValue = order.totalAmount;
      if (isSeller) {
        orderValue = order.items
          .filter((i) => String(i.seller) === String(req.user._id))
          .reduce((sum, i) => sum + i.price * i.quantity, 0);
      }

      if (order.paymentStatus !== 'refunded') {
        totalRevenue += orderValue;
      }

      const dayKey = new Date(order.createdAt).toISOString().slice(0, 10);
      dailyMap[dayKey] = (dailyMap[dayKey] || 0) + orderValue;
    });

    const lowStockCount = products.filter((p) => p.stock <= p.reorderPoint).length;
    const inventoryValue = products.reduce((sum, p) => sum + p.stock * p.price, 0);

    const salesSeries = Object.entries(dailyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-7)
      .map(([date, revenue]) => ({ date, revenue: Math.round(revenue) }));

    // Platform 10% commission calculation for admin visibility
    const platformCommission = Math.round(totalRevenue * 0.1 * 100) / 100;

    res.json({
      success: true,
      message: 'Overview analytics retrieved',
      data: {
        totalProducts: products.length,
        lowStockCount,
        inventoryValue: Math.round(inventoryValue),
        totalOrders: orders.length,
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        platformCommission,
        sellerPayoutEstimate: Math.round((totalRevenue - platformCommission) * 100) / 100,
        totalUsers,
        totalSellers,
        totalDeliveryPartners,
        statusBreakdown,
        salesSeries
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate daily, weekly, or monthly inventory & sales report
// @route   GET /api/analytics/reports?period=daily|weekly|monthly
// @access  Admin, Seller
export const getReports = async (req, res, next) => {
  try {
    const period = req.query.period || 'weekly';
    const days = period === 'daily' ? 1 : period === 'monthly' ? 30 : 7;
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const isSeller = req.user.role === 'seller';
    const orderQuery = {
      createdAt: { $gte: since },
      orderStatus: { $ne: 'cancelled' }
    };
    if (isSeller) orderQuery['items.seller'] = req.user._id;

    const orders = await Order.find(orderQuery);

    let sellerProductIds = null;
    if (isSeller) {
      const prods = await Product.find({ seller: req.user._id }).select('_id');
      sellerProductIds = prods.map((p) => p._id);
    }

    const logQuery = { createdAt: { $gte: since } };
    if (sellerProductIds) logQuery.product = { $in: sellerProductIds };

    const logs = await StockLog.find(logQuery).populate('product', 'name sku');

    const stockSummary = { sale: 0, purchase: 0, return: 0, cancel: 0, adjustment: 0 };
    logs.forEach((log) => {
      stockSummary[log.changeType] = (stockSummary[log.changeType] || 0) + Math.abs(log.quantityChange);
    });

    const periodRevenue = orders.reduce((sum, o) => {
      if (o.paymentStatus === 'refunded') return sum;
      if (!isSeller) return sum + o.totalAmount;
      return (
        sum +
        o.items
          .filter((i) => String(i.seller) === String(req.user._id))
          .reduce((s, i) => s + i.price * i.quantity, 0)
      );
    }, 0);

    res.json({
      success: true,
      message: `${period} report generated successfully`,
      data: {
        period,
        days,
        ordersCount: orders.length,
        periodRevenue: Math.round(periodRevenue * 100) / 100,
        stockSummary,
        recentLogs: logs.slice(0, 20)
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Sales prediction (7-day moving average & reorder advice)
// @route   GET /api/analytics/sales-prediction
// @access  Admin
export const getSalesPrediction = async (req, res, next) => {
  try {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const orders = await Order.find({
      createdAt: { $gte: thirtyDaysAgo },
      orderStatus: { $ne: 'cancelled' },
      paymentStatus: { $ne: 'refunded' }
    }).select('totalAmount items createdAt');

    const totalLast30 = orders.reduce((sum, o) => sum + o.totalAmount, 0);
    const avgDailyRevenue = orders.length > 0 ? totalLast30 / 30 : 0;
    const predictedNext7Days = Math.round(avgDailyRevenue * 7 * 1.08); // 8% seasonal growth factor
    const predictedNext30Days = Math.round(avgDailyRevenue * 30 * 1.08);

    // Top-selling products and estimated days until stockout
    const productSales = {};
    orders.forEach((o) => {
      o.items.forEach((item) => {
        const key = String(item.product);
        productSales[key] = (productSales[key] || 0) + item.quantity;
      });
    });

    const products = await Product.find({ isActive: true }).select('name sku stock reorderPoint');
    const restockSuggestions = products
      .map((p) => {
        const sold30 = productSales[String(p._id)] || 0;
        const dailyVelocity = sold30 / 30;
        const daysRemaining = dailyVelocity > 0 ? Math.round(p.stock / dailyVelocity) : null;
        return {
          _id: p._id,
          name: p.name,
          sku: p.sku,
          stock: p.stock,
          reorderPoint: p.reorderPoint,
          soldLast30Days: sold30,
          daysUntilStockout: daysRemaining,
          needsAttention: p.stock <= p.reorderPoint || (daysRemaining !== null && daysRemaining <= 14)
        };
      })
      .filter((x) => x.needsAttention)
      .slice(0, 8);

    res.json({
      success: true,
      message: 'Sales prediction generated successfully',
      data: {
        last30DaysRevenue: Math.round(totalLast30),
        avgDailyRevenue: Math.round(avgDailyRevenue),
        predictedNext7Days,
        predictedNext30Days,
        restockSuggestions
      }
    });
  } catch (error) {
    next(error);
  }
};
