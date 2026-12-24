var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');

var rootRouter = require('./routes/root');
var indexRouter = require('./routes/index');
var pdfRouter = require('./routes/pdf');
var screenshotRouter = require('./routes/screenshot');

var app = express();

// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'pug');

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use('/puppet-show', express.static(path.join(__dirname, 'public')));

// npm puts jquery beside this package, not inside it, when this package is itself installed from npm
app.use('/puppet-show/jquery', express.static(path.dirname(require.resolve('jquery'))));

app.use('/', rootRouter);
app.use('/puppet-show', indexRouter);
app.use('/puppet-show/pdf', pdfRouter);
app.use('/puppet-show/screenshot', screenshotRouter);

// catch 404 and forward to error handler
app.use(function(req, res, next) {
  next(createError(404));
});

// error handler
app.use(function(err, req, res, next) {
  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  // render the error page
  res.status(err.status || 500);
  res.render('error', {title: 'Puppet Show'});
});

module.exports = app;
