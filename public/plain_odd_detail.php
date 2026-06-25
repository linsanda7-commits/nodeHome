<?php
   include('session.php');
   echo "<table><tr><td>";
   echo '<a href = "index.php" class="button-one">Main</a>';
   echo '</td><td>';
   echo '<a href = "plain_odd.php?plain_type=b22" class="button-one">Plain main</a>';
   echo '</td></tr>';
   echo'</table>';

   if ($_SERVER['REQUEST_METHOD']==='POST'){
    $product_id=$_POST['product_id'];
   }
   echo $product_id;

    //create a new mysqli object
    $mysqli= new mysqli($servername, $username, $password, $dbname);
    //check connection
    if ($mysqli->connect_errno){
        echo "Failed to connect to data:".$mysqli->connect_error;
    }
    $sql="SELECT `d`.`product_id`,`d`.`partner_id`,`d`.`qty`,`d`.`deliver`,`d`.`run_serial`,`f`.`remark` FROM `inventory_detail_f` as `d`
        LEFT JOIN `product_follow2_f` as `f` ON `d`.`run_serial`=`f`.`run_serial`
        where `d`.`product_id` = '$product_id' AND `d`.`in_out` = 1 ORDER BY `d`.`deliver` DESC LIMIT 10";
    $stmt=$mysqli->prepare($sql);
    $stmt->execute();
    $result=$stmt->get_result();

    echo "<table><tr><td>";
    echo "product_id</td><td>";   
    echo "partner_id</td><td>";
    echo "qty</td><td>";
    echo "deliver";
    echo "</td><td>remark</td><td>";
    echo "run_serial";
    echo "</td></tr>";

    while($row=$result->fetch_assoc()){
    echo "<tr><td>";
    echo $row['product_id'];
    echo"</td><td>";
    echo $row['partner_id'];
    echo"</td><td style = 'text-align: right'>";
    echo number_format($row['qty'],0);
    echo"</td><td>";
    echo $row['deliver'];
    echo"</td><td>";
    echo $row['remark'];
    echo"</td><td>";
    echo '<a href = "plain_odd_remark.php?id='.$row['run_serial'].'"class="button">';
    echo $row['run_serial'];                
    echo"</td></tr>";
    }
    echo "</table>";
    $stmt->close();
    $mysqli->close();
?>
<!DOCTYPE html>
<html lang="en">
    <head>
        <link rel="stylesheet" href="css/styles.css">
        <title>invoce</title>
        <style>
            a{
                font-size: 20px;
            }

            li{
                font-size: 20px;
                display: inline;
            }
            tr td{
                font-size: 20px;
                padding: 5px 10px;
            }
            .container{
            font-size: 12px;
            }
            .button{
            display: inline-block;
            border-radius: 4px;   
            border: none;
            color: #OOFFOO;
            text-align: center;
            font-size: 16px;
            padding: 10px;
            width: 120px;
            cursor: pointer;
            margin: 5px;
            }
            .button:hover{
            background-color: #3c8dbc;    
            }
        </style>
    </head>
</html>
