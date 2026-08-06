import jwt from 'jsonwebtoken';
import logger from '../utils/logger.js';

/**
 * Authentication middleware (optional for this app)
 * Verifies JWT token if provided
 */
export const authenticate = (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      // No token provided - allow anonymous access
      req.user = null;
      return next();
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default-secret');
    
    req.user = decoded;
    logger.debug('User authenticated', { userId: decoded.id });
    
    next();

  } catch (error) {
    logger.warn('Authentication failed', { error: error.message });
    
    // Invalid token - allow anonymous access
    req.user = null;
    next();
  }
};

/**
 * Require authentication (strict)
 */
export const requireAuth = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'No authentication token provided'
      });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default-secret');
    
    req.user = decoded;
    next();

  } catch (error) {
    logger.warn('Authentication required but failed', { error: error.message });
    
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token'
    });
  }
};

/**
 * Generate JWT token
 */
export const generateToken = (userId, expiresIn = '7d') => {
  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET || 'default-secret',
    { expiresIn }
  );
};

/**
 * Verify token
 */
export const verifyToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET || 'default-secret');
  } catch (error) {
    return null;
  }
};

export default authenticate;
