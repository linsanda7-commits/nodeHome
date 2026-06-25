<?php
   include('session.php');
   date_default_timezone_set('Asia/Yangon');
   echo "<table><tr><td>";
   echo '<a href = "index.php" class="button-one">Main</a>';
   echo '</td><td>';
   echo '<a href = "plain_odd.php?plain_type=b22" class="button-one">Plain main</a>';
   echo '</td></tr>';
   echo'</table>';

   if (isset($_GET['id'])){
    $myRun_serial = $_GET['id'];
    $_SESSION['run_serial']=$myRun_serial;
   }

    echo $myRun_serial;

    //create a new mysqli object
    $mysqli= new mysqli($servername, $username, $password, $dbname);
    //check connection
    if ($mysqli->connect_errno){
        echo "Failed to connect to data:".$mysqli->connect_error;
    }
    if ($_SERVER["REQUEST_METHOD"]==="POST"){
        $remark_text=$_POST['remark'];
//        $sql="UPDATE product_follow2_f SET remark =? WHERE run_serial =?";
//        $stmt=$mysqli->prepare($sql);
        $stmt=$mysqli->prepare("SELECT `f`.`run_serial`,`p`.`product_invoice_id` 
        FROM `product_follow2_f` as `f` LEFT JOIN `inventory_detail_f` as `i` 
        ON `f`.`run_serial` = `i`.`run_serial` LEFT JOIN `product_invoice_f` as `p` ON `i`.`product_id`=`p`.`product_id`
        WHERE `f`.`run_serial`=(?)");
        $stmt->bind_param("s", $_SESSION['run_serial']);
        $stmt->execute();
        $result=$stmt->get_result();
        $mydate= date("Y-m-d H:i:s");
        if ($result->num_rows>0){
            $stmt=$mysqli->prepare("UPDATE `product_follow2_f` as `p` SET `p`.`remark` =(?), `p`.`update` =(?), `p`.`valid`=0 WHERE 
            `p`.`run_serial` =(?)");
            #$stmt=$mysqli->prepare("UPDATE product_follow2_f SET remark =(?), valid=0 WHERE 
            #run_serial =(?)");
            $stmt->bind_param("sss", $remark_text,$mydate,$_SESSION['run_serial']);
            $stmt->execute();
            if($stmt->affected_rows>0){
                echo "data saved OK";
            } else {
                echo "error saving data";
            }
        } else {
            $stmt=$mysqli->prepare("SELECT `p`.`product_invoice_id` FROM `inventory_detail_f` as `i` LEFT JOIN `product_invoice_f` as `p` ON `i`.`product_id`=`p`.`product_id` WHERE `i`.`run_serial`=(?)");
            $stmt->bind_param("s", $_SESSION['run_serial']);
            $stmt->execute();
            $result=$stmt->get_result();
            while($row = $result->fetch_assoc()) {
                $product_invoice_id= $row['product_invoice_id'];
            }
            $stmt=$mysqli->prepare("INSERT INTO product_follow2_f (run_serial,follow_code_fk,item_id_fk,user,valid,balance,remark) VALUES(?,?,?,?,?,?,?)");
            #$stmt=$mysqli->prepare("INSERT INTO `product_follow2_f` as `p` (`p`.`run_serial`,`p`.`follow_code_fk`,`p`.`update`,
            #`p`.`item_id_fk`,`p`.`user`,`p`.`valid`,`p`.`balance`,`p`.`remark`) VALUES(?,?,?,?,?,?,?,?)");
            $stmt->bind_param("siisiis", $_SESSION['run_serial'],$code,$product_invoice_id,$login_session,$valid,$balance,$remark_text);
            $code=2;
            $valid=0;
            $balance=0;
            $stmt->execute();
            if($stmt->affected_rows>0){
                echo "data saved inserted";
            } else {
                echo "error saving data";
            }
        }
        $stmt->close();
    }

    $sql="SELECT `d`.`product_id`,`d`.`partner_id`,`d`.`qty`,`d`.`deliver`,`d`.`run_serial`,`f`.`remark` FROM `inventory_detail_f` as `d`
        LEFT JOIN `product_follow2_f` as `f` ON `d`.`run_serial`=`f`.`run_serial`
        WHERE `d`.`run_serial` = ? ";
    $stmt=$mysqli->prepare($sql);
    $stmt->bind_param("s", $myRun_serial);
    $stmt->execute();
    $result=$stmt->get_result();
    $row=$result->fetch_assoc();
    $product_id= $row['product_id'];
    $deliver=$row['deliver'];
    $remark=$row['remark'];
?>
<html lang="en">
    <head>
        <link rel="stylesheet" href="css/styles.css">
        <title>product remark entry</title>
        <style>
            label{
                border: 1px solid black;
                padding: 5px;
                margin-right:10px;
            }
            li{
                font-size: 20px;
                display: inline;
            }
            tr td{
                font-size: 20px;
                padding: 5px 10px;
            }
            .my-form{
                display:flex;
                flex-direction:row;
                align-items:stretch;
            }
            .my-form input[type="text"],
            .my-form input[type="submit"]{
                flex:1;
                padding:5px;
                font-size:25px;
                
            }
            .my-form label{
                font-size:25px
            }
        </style>
    </head>
    <body>
        <h1>product remark entry</h1><!-- s10 header -->
        <form action="plain_odd_remark.php" method ="post" class="my-form"><!-- style define should be same as class name-->
            <!--label with php, php_label, label_php-->
<?php
            echo '<label for="remark">'.$product_id.':</label>';
?>
            <label for="remark"><?php echo $deliver;?></label>
            <input type ="text" id="remark" name="remark" value="<?php echo $remark;?>"><!--value should have "" -->
            <input type="submit" value="submit">
    </body>       
